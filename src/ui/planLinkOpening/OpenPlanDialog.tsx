import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { useId } from "react";
import type { StoredPlan } from "@/storedPlan";
import { PlanComparisonTable } from "@/ui/planLinkOpening/PlanComparisonTable";
import { clearPlanLinkFromAddressBar } from "@/ui/planLinkOpening/planLinkInAddressBar";
import { PlanLinkPassphraseForm } from "@/ui/planLinkOpening/PlanLinkPassphraseForm";
import { PlanLinkRefusal } from "@/ui/planLinkOpening/PlanLinkRefusal";
import { useOpenPlanLink } from "@/ui/planLinkOpening/useOpenPlanLink";
import { useIsPhone } from "@/ui/useIsPhone";

/**
 * The dialog a plan link opens in a browser that has a plan. It compares the link's plan with this browser's and asks
 * which to keep. A link this browser's key doesn't open asks for its passphrase first. A link the planner can't open
 * shows why. Full screen on a phone.
 */
export function OpenPlanDialog({
  planLink,
  storedPlan,
  onReplace,
  onDismiss,
}: {
  planLink: string;
  /** This browser's stored plan. */
  storedPlan: StoredPlan;
  /** Called with the link's stored plan, once the household chooses it. */
  onReplace: (linkStoredPlan: StoredPlan) => void;
  /** Called when this browser's plan is kept, or a link that can't be opened is closed. */
  onDismiss: () => void;
}) {
  const { result, isOpeningWithPassphrase, openWithPassphrase } =
    useOpenPlanLink(planLink, storedPlan.passphraseKey);
  const isPhone = useIsPhone();
  const titleId = useId();
  if (!result) return null;
  const isRefused = result.status === "newer" || result.status === "damaged";
  const keepBrowserPlan = () => {
    clearPlanLinkFromAddressBar(planLink);
    onDismiss();
  };
  return (
    // The dialog gets no onClose, so Escape or a press outside it doesn't lose the link or a passphrase being typed.
    <Dialog open fullScreen={isPhone} maxWidth="md" aria-labelledby={titleId}>
      <DialogTitle id={titleId}>
        {isRefused ? "This link can't be opened" : "Open this plan?"}
      </DialogTitle>
      {isRefused && (
        <>
          <DialogContent>
            <PlanLinkRefusal status={result.status} />
          </DialogContent>
          <DialogActions>
            <Button onClick={onDismiss}>Close</Button>
          </DialogActions>
        </>
      )}
      {(result.status === "passphraseNeeded" ||
        result.status === "wrongPassphrase") && (
        <DialogContent>
          <PlanLinkPassphraseForm
            wasPassphraseWrong={result.status === "wrongPassphrase"}
            isOpeningLink={isOpeningWithPassphrase}
            onSubmit={openWithPassphrase}
            dismissLabel="Keep this browser's plan"
            onDismiss={keepBrowserPlan}
          />
        </DialogContent>
      )}
      {result.status === "opened" && (
        <>
          <DialogContent>
            <DialogContentText sx={{ mb: 1 }}>
              This browser can keep only one plan. Which one should it keep?
            </DialogContentText>
            <PlanComparisonTable
              linkPlan={result.storedPlan.plan}
              linkMadeAt={result.linkMadeAt}
              browserStoredPlan={storedPlan}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={keepBrowserPlan}>Keep this browser's plan</Button>
            <Button
              variant="contained"
              onClick={() => {
                onReplace(result.storedPlan);
              }}
            >
              Replace with the link's plan
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
