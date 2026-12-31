import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import type { SharingStatus } from "@/storedPlan";

/**
 * Says that this browser can't save the plan. Unless the plan link has the latest plan, it also asks the household to
 * share the plan before closing the page.
 */
export function SaveWarningBanner({
  sharingStatus: { lastShared, unsharedChanges },
  onOpenSharePanel,
}: {
  sharingStatus: SharingStatus;
  onOpenSharePanel: () => void;
}) {
  const isLatestPlanShared = lastShared !== null && unsharedChanges === null;
  return (
    <Alert
      severity="error"
      square
      action={
        isLatestPlanShared ? null : (
          <Button color="inherit" size="small" onClick={onOpenSharePanel}>
            Share
          </Button>
        )
      }
    >
      This browser can't save the plan.
      {!isLatestPlanShared &&
        " Share it before closing this page to keep the latest version."}
    </Alert>
  );
}
