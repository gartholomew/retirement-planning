import CloseIcon from "@mui/icons-material/Close";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRef, useState } from "react";
import { derivePassphraseKey } from "@/planLink";
import type {
  PassphraseKey,
  Share,
  SharingStatus,
  StoredPlan,
} from "@/storedPlan";
import { useIsPhone } from "@/ui/useIsPhone";
import { DialogDrawer } from "@/ui/workspace/DialogDrawer";
import { PlanLinkSection } from "@/ui/workspace/sharing/PlanLinkSection";
import { RemovePlanSection } from "@/ui/workspace/sharing/RemovePlanSection";
import { SetPassphraseForm } from "@/ui/workspace/sharing/SetPassphraseForm";
import { SharingStatusBox } from "@/ui/workspace/sharing/SharingStatusBox";

/**
 * The "Share the plan" panel: a side panel, or a bottom sheet on a phone. It shows when the plan was last shared and what
 * changed since. Below that, it asks for the plan passphrase until one is set, then shows the plan link and the ways to
 * share it. At its foot, it offers to remove the plan from this browser.
 */
export function SharePanel({
  isOpen,
  onClose,
  storedPlan,
  sharingStatus,
  onPassphraseSet,
  onShare,
  onRemovePlan,
}: {
  isOpen: boolean;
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
  const [isDerivingKey, setIsDerivingKey] = useState(false);
  const passphraseFieldRef = useRef<HTMLInputElement>(null);
  const copyLinkButtonRef = useRef<HTMLButtonElement>(null);
  const focusNextSharingStep = () => {
    // Setting the passphrase replaces its field with "Copy link". In the moment before the plan link is made, neither is
    // on the page, and the focus stays where it is.
    (copyLinkButtonRef.current ?? passphraseFieldRef.current)?.focus();
  };
  const isPhone = useIsPhone();
  const setPlanPassphrase = async (passphrase: string) => {
    setIsDerivingKey(true);
    // "Set passphrase" stops loading even when deriving the key fails. That isn't done in a `try`/`finally`, since React
    // Compiler doesn't optimise a component that has one.
    try {
      onPassphraseSet(await derivePassphraseKey(passphrase));
    } catch (error) {
      reportError(error);
    }
    setIsDerivingKey(false);
  };
  return (
    <DialogDrawer
      label="Share the plan"
      anchor={isPhone ? "bottom" : "right"}
      // The drawer gets no onClose, so Escape or a press outside the panel doesn't lose a passphrase being typed.
      isOpen={isOpen}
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
            disabled={isDerivingKey}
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
          <SetPassphraseForm
            passphraseFieldRef={passphraseFieldRef}
            isDerivingKey={isDerivingKey}
            onSubmit={(passphrase) => {
              void setPlanPassphrase(passphrase);
            }}
            onCancel={onClose}
          />
        )}
        <RemovePlanSection
          // Waits, like "Close", until a passphrase being set is saved. A removed plan has nowhere to save it.
          isDisabled={isDerivingKey}
          savedScenarioCount={plan.scenarios.length}
          sharingStatus={sharingStatus}
          onShareFirst={focusNextSharingStep}
          onRemove={onRemovePlan}
        />
      </Stack>
    </DialogDrawer>
  );
}
