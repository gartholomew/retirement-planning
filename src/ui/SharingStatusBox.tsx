import Alert from "@mui/material/Alert";
import type { SharingStatus } from "@/storedPlan";
import { daysAgoAndDateInWords } from "@/ui/daysAgoAndDateInWords";

/**
 * Says when the plan was last shared, when it first changed since, and what changed. Amber when the share reminder is
 * due.
 */
export function SharingStatusBox({
  sharingStatus: { lastShared, unsharedChanges, shareReminderDue },
}: {
  sharingStatus: SharingStatus;
}) {
  return (
    <Alert severity={shareReminderDue ? "warning" : "info"} icon={false}>
      {lastShared ? (
        <div>Last shared: {daysAgoAndDateInWords(lastShared)}</div>
      ) : (
        "Not shared yet."
      )}
      {unsharedChanges && (
        <>
          <div>
            First change since last share:{" "}
            {daysAgoAndDateInWords(unsharedChanges.firstChange)}
          </div>
          <div>
            Changed since:{" "}
            {unsharedChanges.changes
              .map((change) =>
                change.kind === "household" ? "the household" : change.name,
              )
              .join(", ")}
          </div>
        </>
      )}
    </Alert>
  );
}
