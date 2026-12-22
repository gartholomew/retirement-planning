import CloseIcon from "@mui/icons-material/Close";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import type { Theme } from "@mui/material/styles";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useEffect, useState } from "react";
import { derivePassphraseKey, makePlanLink } from "@/planLink";
import type { PassphraseKey, Plan, StoredPlan } from "@/storedPlan";
import { DialogDrawer } from "@/ui/DialogDrawer";

/**
 * The sharing status chip, and the "Share the plan" panel it opens: a side panel, or a bottom sheet on a phone. The
 * panel asks for the plan passphrase until one is set, then shows the plan link.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/90): shortcut: the panel offers the link as text only,
// and nothing counts the changes to share, prompts the household to share them or protects the browser's storage; add
// the QR code, the count of changes, the status box, the chip's amber colour, the banners and storage protection.
export function PlanSharing({
  storedPlan: { plan, passphraseKey },
  onPassphraseSet,
}: {
  storedPlan: StoredPlan;
  onPassphraseSet: (passphraseKey: PassphraseKey) => void;
}) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [derivingKey, setDerivingKey] = useState(false);
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));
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
      <Chip
        label="Not shared yet"
        variant="outlined"
        aria-haspopup="dialog"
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
          {passphraseKey ? (
            <PlanLinkSection plan={plan} passphraseKey={passphraseKey} />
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
          Links are locked with a passphrase. New devices ask for it the first
          time they open a link. Keep it in a password manager.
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

/** The plan link, made again each time this section appears or the plan changes. Shows nothing until the link is made. */
function PlanLinkSection({
  plan,
  passphraseKey,
}: {
  plan: Plan;
  passphraseKey: PassphraseKey;
}) {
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
  }, [plan, passphraseKey]);
  if (!planLink) return null;
  return (
    <TextField
      label="Plan link"
      size="small"
      value={planLink}
      onFocus={(event) => {
        event.target.select();
      }}
      slotProps={{ htmlInput: { readOnly: true } }}
    />
  );
}

/** Copies the text, and says in its label whether that worked. A `key` of the text brings the label back for new text. */
function CopyButton({ label, text }: { label: string; text: string }) {
  const [copyOutcomeLabel, setCopyOutcomeLabel] = useState<string | null>(null);
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setCopyOutcomeLabel("Couldn't copy");
      return;
    }
    setCopyOutcomeLabel("Copied");
  };
  return (
    <Button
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
