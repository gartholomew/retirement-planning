import CloseIcon from "@mui/icons-material/Close";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState, type Ref } from "react";
import { derivePassphraseKey, makePlanLink } from "@/planLink";
import type {
  PassphraseKey,
  Plan,
  Share,
  SharingStatus,
  StoredPlan,
} from "@/storedPlan";
import { DialogDrawer } from "@/ui/DialogDrawer";
import { PlanLinkQrCode } from "@/ui/PlanLinkQrCode";
import { RemovePlanSection } from "@/ui/RemovePlanSection";
import { SharingStatusBox } from "@/ui/SharingStatusBox";
import { useIsPhone } from "@/ui/useIsPhone";
import { useStartOfToday } from "@/ui/useStartOfToday";

/**
 * The "Share the plan" panel: a side panel, or a bottom sheet on a phone. It shows when the plan was last shared and what
 * changed since. Below that, it asks for the plan passphrase until one is set, then shows the plan link and the ways to
 * share it. At its foot, it offers to remove the plan from this browser.
 */
export function SharePanel({
  open,
  onClose,
  storedPlan,
  sharingStatus,
  onPassphraseSet,
  onShare,
  onRemovePlan,
}: {
  open: boolean;
  onClose: () => void;
  storedPlan: StoredPlan;
  sharingStatus: SharingStatus;
  onPassphraseSet: (passphraseKey: PassphraseKey) => void;
  /** Called each time the plan link is copied or sent, or its QR code is shown, with the share the link carries. */
  onShare: (share: Share) => void;
  /** Called once the household confirms removing the plan. */
  onRemovePlan: () => void;
}) {
  const { plan, passphraseKey } = storedPlan;
  const [derivingKey, setDerivingKey] = useState(false);
  const passphraseFieldRef = useRef<HTMLInputElement>(null);
  const copyLinkButtonRef = useRef<HTMLButtonElement>(null);
  const focusNextSharingStep = () => {
    // Setting the passphrase replaces its field with "Copy link". In the moment before the plan link is made, neither is
    // on the page, and the focus stays where it is.
    (copyLinkButtonRef.current ?? passphraseFieldRef.current)?.focus();
  };
  const isPhone = useIsPhone();
  const setPlanPassphrase = async (passphrase: string) => {
    setDerivingKey(true);
    // "Set passphrase" stops loading even when deriving the key fails. That isn't done in a `try`/`finally`, since React
    // Compiler doesn't optimise a component that has one.
    try {
      onPassphraseSet(await derivePassphraseKey(passphrase));
    } catch (error) {
      reportError(error);
    }
    setDerivingKey(false);
  };
  return (
    <DialogDrawer
      label="Share the plan"
      anchor={isPhone ? "bottom" : "right"}
      // The drawer gets no onClose, so Escape or a press outside the panel doesn't lose a passphrase being typed.
      open={open}
    >
      <Stack spacing={2} sx={{ p: 2 }}>
        <Stack
          direction="row"
          sx={{ justifyContent: "space-between", alignItems: "center" }}
        >
          <Typography variant="h6" component="h2">
            Share the plan
          </Typography>
          {/* Closing the panel wouldn't stop a passphrase being set, and a set passphrase can't be changed. So "Close"
              waits until it's set. */}
          <IconButton
            aria-label="Close"
            disabled={derivingKey}
            onClick={onClose}
          >
            <CloseIcon />
          </IconButton>
        </Stack>
        <SharingStatusBox sharingStatus={sharingStatus} />
        {passphraseKey ? (
          <PlanLinkSection
            plan={plan}
            passphraseKey={passphraseKey}
            copyLinkButtonRef={copyLinkButtonRef}
            onShare={onShare}
          />
        ) : (
          <PassphraseForm
            passphraseFieldRef={passphraseFieldRef}
            derivingKey={derivingKey}
            onSubmit={(passphrase) => {
              void setPlanPassphrase(passphrase);
            }}
            onCancel={onClose}
          />
        )}
        <RemovePlanSection
          // Waits, like "Close", until a passphrase being set is saved. A removed plan has nowhere to save it.
          disabled={derivingKey}
          savedScenarioCount={plan.scenarios.length}
          sharingStatus={sharingStatus}
          onShareFirst={focusNextSharingStep}
          onRemove={onRemovePlan}
        />
      </Stack>
    </DialogDrawer>
  );
}

/** Asks for the plan passphrase, in plain text so a typo shows. */
function PassphraseForm({
  passphraseFieldRef,
  derivingKey,
  onSubmit,
  onCancel,
}: {
  passphraseFieldRef: Ref<HTMLInputElement>;
  /** Whether the key is being derived from the submitted passphrase, which can take long enough to notice. */
  derivingKey: boolean;
  onSubmit: (passphrase: string) => void;
  onCancel: () => void;
}) {
  const [passphrase, setPassphrase] = useState("");
  const [submitAttempted, setSubmitAttempted] = useState(false);
  // An emoji is one character, though its length in JavaScript is 2.
  const characterCount = Array.from(passphrase).length;
  const passphraseTooShort = characterCount < minimumPassphraseLength;
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitAttempted(true);
        if (!passphraseTooShort) onSubmit(passphrase);
      }}
    >
      <Stack spacing={2}>
        <Typography variant="body2" color="textSecondary">
          This passphrase will be needed to open the plan on another device.
          Save it in a password manager.
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
          <TextField
            inputRef={passphraseFieldRef}
            label="Passphrase"
            size="small"
            fullWidth
            value={passphrase}
            onChange={(event) => {
              setPassphrase(event.target.value);
            }}
            error={passphraseTooShort && (submitAttempted || passphrase !== "")}
            helperText={`At least ${String(minimumPassphraseLength)} characters (${String(characterCount)} so far)`}
            autoComplete="off"
            slotProps={{
              htmlInput: {
                // The passphrase on screen stays the one being set.
                readOnly: derivingKey,
                // Some browsers send the text of a spell-checked field to a server.
                spellCheck: false,
                // A phone would otherwise change the passphrase as it's typed.
                autoCapitalize: "none",
                autoCorrect: "off",
              },
            }}
          />
          <CopyButton key={passphrase} label="Copy" text={passphrase} />
        </Stack>
        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button disabled={derivingKey} onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={derivingKey}>
            Set passphrase
          </Button>
        </Stack>
      </Stack>
    </form>
  );
}

/**
 * The plan link and the ways to share it. The link is made again each time this section appears, the plan changes or a
 * new day starts. Shows nothing until the link is made.
 */
function PlanLinkSection({
  plan,
  passphraseKey,
  copyLinkButtonRef,
  onShare,
}: {
  plan: Plan;
  passphraseKey: PassphraseKey;
  copyLinkButtonRef: Ref<HTMLButtonElement>;
  onShare: (share: Share) => void;
}) {
  const startOfToday = useStartOfToday();
  // The link stays on screen with its own share while the link for a changed plan is being made.
  const [planLinkAndShare, setPlanLinkAndShare] = useState<{
    planLink: string;
    share: Share;
  } | null>(null);
  useEffect(() => {
    let planLinkOutdated = false;
    const updatePlanLink = async () => {
      const share = { at: Date.now(), plan };
      const linkFragment = await makePlanLink(share, passphraseKey);
      if (!planLinkOutdated)
        setPlanLinkAndShare({
          planLink: `${location.origin}${location.pathname}#${linkFragment}`,
          share,
        });
    };
    void updatePlanLink();
    return () => {
      planLinkOutdated = true;
    };
    // A share has the time its link was made. The link is made again each day, so a panel left open overnight doesn't
    // record yesterday's date.
  }, [plan, passphraseKey, startOfToday]);
  if (!planLinkAndShare) return null;
  const { planLink, share } = planLinkAndShare;
  const recordShare = () => {
    onShare(share);
  };
  const sendPlanLink = async () => {
    try {
      await navigator.share({ url: planLink });
    } catch {
      // A cancelled or failed send doesn't count as a share.
      return;
    }
    // On Windows a cancelled send counts as a share too, since the browser reports success once its share window opens:
    // https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
    recordShare();
  };
  return (
    <>
      <PlanLinkQrCode key={planLink} planLink={planLink} onShow={recordShare} />
      <TextField
        label="Plan link"
        size="small"
        value={planLink}
        onFocus={(event) => {
          event.target.select();
        }}
        slotProps={{ htmlInput: { readOnly: true } }}
      />
      <Stack direction="row" spacing={1}>
        <CopyButton
          key={planLink}
          ref={copyLinkButtonRef}
          label="Copy link"
          text={planLink}
          variant="contained"
          onCopied={recordShare}
        />
        {"share" in navigator && (
          <Button
            variant="outlined"
            onClick={() => {
              void sendPlanLink();
            }}
          >
            Send…
          </Button>
        )}
      </Stack>
    </>
  );
}

/** Copies the text, and says in its label whether that worked. A `key` of the text brings the label back for new text. */
function CopyButton({
  ref,
  label,
  text,
  variant,
  onCopied,
}: {
  ref?: Ref<HTMLButtonElement>;
  label: string;
  text: string;
  variant?: "contained";
  onCopied?: () => void;
}) {
  const [copyOutcomeLabel, setCopyOutcomeLabel] = useState<string | null>(null);
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setCopyOutcomeLabel("Couldn't copy");
      return;
    }
    setCopyOutcomeLabel("Copied");
    onCopied?.();
  };
  return (
    <Button
      ref={ref}
      variant={variant}
      disabled={text === ""}
      onClick={() => {
        void copyText();
      }}
    >
      {copyOutcomeLabel ?? label}
    </Button>
  );
}

const minimumPassphraseLength = 12;
