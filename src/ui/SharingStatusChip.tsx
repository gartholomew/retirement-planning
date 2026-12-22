import Chip from "@mui/material/Chip";
import { unsharedChangesOf, type StoredPlan } from "@/storedPlan";
import { startOfDay, useStartOfToday } from "@/ui/startOfDay";

/** Says when the plan was last shared and how many changes there are since, and opens the "Share the plan" panel. */
export function SharingStatusChip({
  storedPlan,
  onClick,
}: {
  storedPlan: StoredPlan;
  onClick: () => void;
}) {
  const startOfToday = useStartOfToday();
  return (
    <Chip
      label={sharingStatusInWords(storedPlan, startOfToday)}
      variant="outlined"
      aria-haspopup="dialog"
      onClick={onClick}
    />
  );
}

/** Such as "Not shared yet", "Shared today" or "Shared 3 days ago · 2 changes since". */
function sharingStatusInWords(storedPlan: StoredPlan, startOfToday: number) {
  if (!storedPlan.lastShare) return "Not shared yet";
  const lastSharedInWords = `Shared ${daysAgoInWords(storedPlan.lastShare.at, startOfToday)}`;
  const unsharedChangeCount = unsharedChangesOf(storedPlan).length;
  if (unsharedChangeCount === 0) return lastSharedInWords;
  return `${lastSharedInWords} · ${String(unsharedChangeCount)} ${unsharedChangeCount === 1 ? "change" : "changes"} since`;
}

/** How many calendar days ago a time was: "today", "yesterday" or "3 days ago". A time after today counts as today. */
function daysAgoInWords(time: number, startOfToday: number) {
  // Rounded, since the day the clocks change is an hour shorter or longer.
  const daysAgo = Math.round((startOfToday - startOfDay(time)) / 86_400_000);
  return relativeDays.format(-Math.max(0, daysAgo), "day");
}

const relativeDays = new Intl.RelativeTimeFormat("en-CA", { numeric: "auto" });
