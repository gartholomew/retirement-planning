import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import type { SharingStatus } from "@/storedPlan";
import { monthAndDay } from "@/ui/workspace/sharing/monthAndDay";

/** Asks the household to share the plan when the share reminder is due, so a recent copy exists outside the browser. */
export function SharingBanner({
  sharingStatus: { unsharedChanges, isShareReminderDue },
  onOpenSharePanel,
}: {
  sharingStatus: SharingStatus;
  onOpenSharePanel: () => void;
}) {
  if (!isShareReminderDue) return null;
  return (
    <Alert
      severity="warning"
      square
      action={
        <Button color="inherit" size="small" onClick={onOpenSharePanel}>
          Share
        </Button>
      }
    >
      {unsharedChanges
        ? `Changes since ${monthAndDay.format(unsharedChanges.firstChange.at)} aren't backed up yet.`
        : "The plan is only in this browser. Share it to make a backup."}
    </Alert>
  );
}
