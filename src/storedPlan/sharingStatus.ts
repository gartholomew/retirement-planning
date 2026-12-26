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

export interface PastTime {
  /** Milliseconds since 1970. */
  at: number;
  /** Calendar days, in this browser's time zone. A time after today counts as today. */
  daysAgo: number;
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

function pastTimeOf(at: number, now: number): PastTime {
  // Rounded, since the day the clocks change is an hour shorter or longer.
  const calendarDaysSince = Math.round(
    (startOfDay(now) - startOfDay(at)) / 86_400_000,
  );
  return { at, daysAgo: Math.max(0, calendarDaysSince) };
}

/** The midnight a time's day started at, in this browser's time zone. */
const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);
