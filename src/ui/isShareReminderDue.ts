import type { StoredPlan } from "@/storedPlan";
import { daysAgo } from "@/ui/daysAgo";

/** Whether the plan was never shared, or has had an unshared change for more than 7 days. */
export function isShareReminderDue(
  { lastShare, firstUnsharedChangeAt }: StoredPlan,
  startOfToday: number,
) {
  if (!lastShare) return true;
  return (
    firstUnsharedChangeAt !== null &&
    daysAgo(firstUnsharedChangeAt, startOfToday) > 7
  );
}
