// PROTOTYPE for issue 330, never to be merged.
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import type { SharingStatus } from "@/storedPlan";

/** Shows while the last save failed. It asks for a share only while the plan link doesn't have the latest plan. */
export function UnsavedPlanBanner({
  sharingStatus: { lastShared, unsharedChanges },
  onOpenSharePanel,
}: {
  sharingStatus: SharingStatus;
  onOpenSharePanel: () => void;
}) {
  const linkHasLatestPlan = lastShared !== null && unsharedChanges === null;
  return (
    <Alert
      severity="error"
      square
      action={
        !linkHasLatestPlan && (
          <Button color="inherit" size="small" onClick={onOpenSharePanel}>
            Share
          </Button>
        )
      }
    >
      This browser can&apos;t save the plan.
      {!linkHasLatestPlan &&
        " Share it before closing this page to keep the latest version."}
    </Alert>
  );
}
