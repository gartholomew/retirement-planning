import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import type { StoredPlan } from "@/storedPlan";
import { isShareReminderDue } from "@/ui/isShareReminderDue";
import { useStartOfToday } from "@/ui/startOfDay";

/** Asks the household to share the plan when the share reminder is due, so a recent copy exists outside the browser. */
export function SharingBanner({
  storedPlan,
  onOpenSharePanel,
}: {
  storedPlan: StoredPlan;
  onOpenSharePanel: () => void;
}) {
  const startOfToday = useStartOfToday();
  if (!isShareReminderDue(storedPlan, startOfToday)) return null;
  const { lastShare, firstUnsharedChangeAt } = storedPlan;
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
      {lastShare && firstUnsharedChangeAt !== null
        ? `Changes since ${monthAndDay.format(firstUnsharedChangeAt)} aren't backed up yet.`
        : "The plan is only in this browser. Share it to make a backup."}
    </Alert>
  );
}

const monthAndDay = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
});
