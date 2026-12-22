import Chip from "@mui/material/Chip";
import { unsharedChangesOf, type StoredPlan } from "@/storedPlan";
import { startOfDay, useStartOfToday } from "@/ui/startOfDay";
import { useIsPhone } from "@/ui/useIsPhone";

/**
 * Says when the plan was last shared and how many changes there are since, and opens the "Share the plan" panel. Once
 * there are unshared changes, the chip on a phone says only how many, to leave room for the scenario tabs.
 */
export function SharingStatusChip({
  storedPlan,
  onClick,
}: {
  storedPlan: StoredPlan;
  onClick: () => void;
}) {
  const startOfToday = useStartOfToday();
  const isPhone = useIsPhone();
  return (
    <Chip
      label={sharingStatusInWords(storedPlan, startOfToday, isPhone)}
      variant="outlined"
      aria-haspopup="dialog"
      onClick={onClick}
    />
  );
}

/** Such as "Not shared yet", "Shared today" or "Shared 3 days ago · 2 changes since", or "2 unshared changes" on a phone. */
function sharingStatusInWords(
  storedPlan: StoredPlan,
  startOfToday: number,
  isPhone: boolean,
) {
  if (!storedPlan.lastShare) return "Not shared yet";
  const lastSharedInWords = `Shared ${daysAgoInWords(storedPlan.lastShare.at, startOfToday)}`;
  const unsharedChangeCount = unsharedChangesOf(storedPlan).length;
  if (unsharedChangeCount === 0) return lastSharedInWords;
  const changeOrChanges = unsharedChangeCount === 1 ? "change" : "changes";
  return isPhone
    ? `${String(unsharedChangeCount)} unshared ${changeOrChanges}`
    : `${lastSharedInWords} · ${String(unsharedChangeCount)} ${changeOrChanges} since`;
}

/** How many calendar days ago a time was: "today", "yesterday" or "3 days ago". A time after today counts as today. */
function daysAgoInWords(time: number, startOfToday: number) {
  // Rounded, since the day the clocks change is an hour shorter or longer.
  const daysAgo = Math.round((startOfToday - startOfDay(time)) / 86_400_000);
  return relativeDays.format(-Math.max(0, daysAgo), "day");
}

const relativeDays = new Intl.RelativeTimeFormat("en-CA", { numeric: "auto" });
