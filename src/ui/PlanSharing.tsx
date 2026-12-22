import CloseIcon from "@mui/icons-material/Close";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { derivePassphraseKey, makePlanLink } from "@/planLink";
import type { PassphraseKey, Plan, StoredPlan } from "@/storedPlan";
import { DialogDrawer } from "@/ui/DialogDrawer";
import { SharingStatusBox } from "@/ui/SharingStatusBox";
import { SharingStatusChip } from "@/ui/SharingStatusChip";
import { useStartOfToday } from "@/ui/startOfDay";
import { useIsPhone } from "@/ui/useIsPhone";

/**
 * The sharing status chip, and the "Share the plan" panel it opens: a side panel, or a bottom sheet on a phone. The
 * panel shows when the plan was last shared and what changed since. Below that, the panel asks for the plan passphrase
 * until one is set, then shows the plan link and the ways to share it.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/90): shortcut: the panel offers the link as text only,
// and nothing prompts the household to share the plan or protects the browser's storage; add the QR code, the amber
// colour of the chip and the status box, the banners and storage protection.
export function PlanSharing({
  storedPlan,
  onPassphraseSet,
  onShare,
}: {
  storedPlan: StoredPlan;
  onPassphraseSet: (passphraseKey: PassphraseKey) => void;
  /** Called each time the plan link is copied or sent, with the plan the link carries. */
  onShare: (sharedPlan: Plan) => void;
}) {
  const { plan, passphraseKey } = storedPlan;
  const [panelOpen, setPanelOpen] = useState(false);
  const [derivingKey, setDerivingKey] = useState(false);
  const isPhone = useIsPhone();
  const closePanel = () => {
    setPanelOpen(false);
  };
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
    <>
      <SharingStatusChip
        storedPlan={storedPlan}
        onClick={() => {
          setPanelOpen(true);
        }}
      />
      {/* No onClose, so Escape or a press outside the panel doesn't lose a passphrase being typed. */}
      <DialogDrawer
        label="Share the plan"
        anchor={isPhone ? "bottom" : "right"}
        open={panelOpen}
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
              onClick={closePanel}
            >
              <CloseIcon />
            </IconButton>
          </Stack>
          <SharingStatusBox storedPlan={storedPlan} />
          {passphraseKey ? (
            <PlanLinkSection
              plan={plan}
              passphraseKey={passphraseKey}
              onShare={() => {
                onShare(plan);
              }}
            />
          ) : (
            <PassphraseForm
              derivingKey={derivingKey}
              onSubmit={(passphrase) => {
                void setPlanPassphrase(passphrase);
              }}
              onCancel={closePanel}
            />
          )}
        </Stack>
      </DialogDrawer>
    </>
  );
}

/** Asks for the plan passphrase, in plain text so a typo shows. */
function PassphraseForm({
  derivingKey,
  onSubmit,
  onCancel,
}: {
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
  onShare,
}: {
  plan: Plan;
  passphraseKey: PassphraseKey;
  onShare: () => void;
}) {
  const startOfToday = useStartOfToday();
  const [planLink, setPlanLink] = useState<string | null>(null);
  useEffect(() => {
    let planLinkOutdated = false;
    const updatePlanLink = async () => {
      const linkFragment = await makePlanLink(plan, passphraseKey, Date.now());
      if (!planLinkOutdated)
        setPlanLink(`${location.origin}${location.pathname}#${linkFragment}`);
    };
    void updatePlanLink();
    return () => {
      planLinkOutdated = true;
    };
    // A link records when it was made. Made again each day, it has the same date as the share this browser records.
  }, [plan, passphraseKey, startOfToday]);
  if (!planLink) return null;
  const sendPlanLink = async () => {
    try {
      await navigator.share({ url: planLink });
    } catch {
      // A cancelled or failed send doesn't count as a share.
      return;
    }
    // On Windows a cancelled send counts as a share too, since the browser reports success once its share window opens:
    // https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
    onShare();
  };
  return (
    <>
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
          label="Copy link"
          text={planLink}
          variant="contained"
          onCopied={onShare}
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
  label,
  text,
  variant,
  onCopied,
}: {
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
