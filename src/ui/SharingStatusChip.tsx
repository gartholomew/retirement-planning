import Chip from "@mui/material/Chip";
import type { StoredPlan } from "@/storedPlan";
import { startOfDay, useStartOfToday } from "@/ui/startOfDay";

/** Says when the plan was last shared, and opens the "Share the plan" panel. */
export function SharingStatusChip({
  lastShare,
  onClick,
}: {
  lastShare: StoredPlan["lastShare"];
  onClick: () => void;
}) {
  const startOfToday = useStartOfToday();
  return (
    <Chip
      label={
        lastShare
          ? `Shared ${daysAgoInWords(lastShare.at, startOfToday)}`
          : "Not shared yet"
      }
      variant="outlined"
      aria-haspopup="dialog"
      onClick={onClick}
    />
  );
}

/** How many calendar days ago a time was: "today", "yesterday" or "3 days ago". A time after today counts as today. */
function daysAgoInWords(time: number, startOfToday: number) {
  // Rounded, since the day the clocks change is an hour shorter or longer.
  const daysAgo = Math.round((startOfToday - startOfDay(time)) / 86_400_000);
  return relativeDays.format(-Math.max(0, daysAgo), "day");
}

const relativeDays = new Intl.RelativeTimeFormat("en-CA", { numeric: "auto" });
