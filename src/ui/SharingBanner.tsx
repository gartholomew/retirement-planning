import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import type { StoredPlan } from "@/storedPlan";
import { isTimeToShare } from "@/ui/isTimeToShare";
import { useStartOfToday } from "@/ui/startOfDay";

/** Asks the household to share the plan when it's time to share, so a recent copy of it is kept outside this browser. */
export function SharingBanner({
  storedPlan,
  onOpenSharePanel,
}: {
  storedPlan: StoredPlan;
  onOpenSharePanel: () => void;
}) {
  const startOfToday = useStartOfToday();
  if (!isTimeToShare(storedPlan, startOfToday)) return null;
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
