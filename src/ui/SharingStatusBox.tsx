import Alert from "@mui/material/Alert";
import { unsharedChangesOf, type StoredPlan } from "@/storedPlan";
import { daysAgoInWords } from "@/ui/daysAgo";
import { isTimeToShare } from "@/ui/isTimeToShare";
import { useStartOfToday } from "@/ui/startOfDay";

/** Says when the plan was last shared, when it first changed since, and what changed. Amber when it's time to share. */
export function SharingStatusBox({ storedPlan }: { storedPlan: StoredPlan }) {
  const startOfToday = useStartOfToday();
  const { lastShare, firstUnsharedChangeAt } = storedPlan;
  const daysAgoAndDate = (time: number) =>
    `${daysAgoInWords(time, startOfToday)} (${dateFormat.format(time)})`;
  return (
    <Alert
      severity={isTimeToShare(storedPlan, startOfToday) ? "warning" : "info"}
      icon={false}
    >
      {lastShare ? (
        <div>Last shared: {daysAgoAndDate(lastShare.at)}</div>
      ) : (
        "Not shared yet."
      )}
      {firstUnsharedChangeAt !== null && (
        <>
          <div>
            First change since last share:{" "}
            {daysAgoAndDate(firstUnsharedChangeAt)}
          </div>
          <div>
            Changed since:{" "}
            {unsharedChangesOf(storedPlan)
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

const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" });
