import Alert from "@mui/material/Alert";
import type { SharingStatus, PastTime } from "@/storedPlan";
import { daysAgoInWords } from "@/ui/daysAgoInWords";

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
        <div>Last shared: {daysAgoAndDate(lastShared)}</div>
      ) : (
        "Not shared yet."
      )}
      {unsharedChanges && (
        <>
          <div>
            First change since last share:{" "}
            {daysAgoAndDate(unsharedChanges.firstChange)}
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

const daysAgoAndDate = ({ at, daysAgo }: PastTime) =>
  `${daysAgoInWords(daysAgo)} (${dateFormat.format(at)})`;

const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" });
