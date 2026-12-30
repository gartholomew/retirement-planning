import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { useState } from "react";
import { flushSync } from "react-dom";
import type { SharingStatus } from "@/storedPlan";
import { monthAndDay } from "@/ui/workspace/sharing/monthAndDay";

/** The "Remove the plan from this browser" button, and the dialog that asks before removing it. */
export function RemovePlanSection({
  isDisabled,
  savedScenarioCount,
  sharingStatus,
  onShareFirst,
  onRemove,
}: {
  isDisabled: boolean;
  savedScenarioCount: number;
  sharingStatus: SharingStatus;
  /** Called once "Share first" has closed the dialog and the button has the focus back, so it can move the focus on. */
  onShareFirst: () => void;
  onRemove: () => void;
}) {
  const [isRemovePlanDialogOpen, setIsRemovePlanDialogOpen] = useState(false);
  const closeRemovePlanDialog = () => {
    setIsRemovePlanDialogOpen(false);
  };
  return (
    <>
      <Button
        disabled={isDisabled}
        onClick={() => {
          setIsRemovePlanDialogOpen(true);
        }}
        sx={{ alignSelf: "flex-start" }}
      >
        Remove the plan from this browser
      </Button>
      <RemovePlanDialog
        isOpen={isRemovePlanDialogOpen}
        savedScenarioCount={savedScenarioCount}
        sharingStatus={sharingStatus}
        onCancel={closeRemovePlanDialog}
        onShareFirst={() => {
          // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- a closing dialog gives the focus back to the button that opened it, which has to happen before `onShareFirst` moves the focus.
          flushSync(closeRemovePlanDialog);
          onShareFirst();
        }}
        onRemove={onRemove}
      />
    </>
  );
}

/**
 * Asks before the plan is removed from this browser. When no plan link has the whole plan as it is now, it warns what
 * will be lost and offers "Share first".
 */
function RemovePlanDialog({
  isOpen,
  savedScenarioCount,
  sharingStatus,
  onCancel,
  onShareFirst,
  onRemove,
}: {
  isOpen: boolean;
  savedScenarioCount: number;
  sharingStatus: SharingStatus;
  onCancel: () => void;
  onShareFirst: () => void;
  onRemove: () => void;
}) {
  const lossWarning = lossWarningOf(sharingStatus);
  const scenarioOrScenarios =
    savedScenarioCount === 1 ? "scenario" : "scenarios";
  return (
    <Dialog open={isOpen} onClose={onCancel}>
      <DialogTitle>Remove the plan from this browser?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          This deletes the household and its {savedScenarioCount} saved{" "}
          {scenarioOrScenarios} from this browser.
          {sharingStatus.lastShared &&
            " Other devices and links already sent will keep their copies."}
        </DialogContentText>
        {lossWarning && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {lossWarning}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        {lossWarning && <Button onClick={onShareFirst}>Share first</Button>}
        <Button variant="contained" onClick={onRemove}>
          Remove
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** The warning of what removing the plan would lose, or null when a plan link has the whole plan. */
function lossWarningOf({ lastShared, unsharedChanges }: SharingStatus) {
  if (!lastShared) return "The plan has never been shared, so it'll be lost.";
  if (!unsharedChanges) return null;
  return `Changes since ${monthAndDay.format(unsharedChanges.firstChange.at)} aren't in any link, so they'll be lost.`;
}
