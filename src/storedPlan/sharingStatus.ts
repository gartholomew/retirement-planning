import { pastTimeOf, type PastTime } from "@/storedPlan/pastTime";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";
import {
  unsharedChangesOf,
  type UnsharedChange,
} from "@/storedPlan/unsharedChanges";

/** When the plan was last shared, what has changed since, and whether the share reminder is due. */
export interface SharingStatus {
  /** null if the plan was never shared. */
  lastShared: PastTime | null;
  /** null if there are none. */
  unsharedChanges: {
    changes: UnsharedChange[];
    /** When the first of the changes was made. */
    firstChange: PastTime;
  } | null;
  shareReminderDue: boolean;
}

/** A stored plan's sharing status on the day `now` falls in. `now` is in milliseconds since 1970. */
export function sharingStatusOf(
  storedPlan: StoredPlan,
  now: number,
): SharingStatus {
  const { lastShare } = storedPlan;
  if (!lastShare)
    return { lastShared: null, unsharedChanges: null, shareReminderDue: true };
  const changes = unsharedChangesOf(storedPlan);
  const unsharedChanges =
    changes.length === 0
      ? null
      : {
          changes,
          // The stored plan check accepts unshared changes without a time for the first one. Unshared changes without
          // that time count from the last share, since none can have been made before it.
          firstChange: pastTimeOf(
            lastShare.firstUnsharedChangeAt ?? lastShare.at,
            now,
          ),
        };
  return {
    lastShared: pastTimeOf(lastShare.at, now),
    unsharedChanges,
    shareReminderDue:
      unsharedChanges !== null && unsharedChanges.firstChange.daysAgo > 7,
  };
}
