import { startOfDay } from "@/ui/startOfDay";

/** How many calendar days ago a time was: "today", "yesterday" or "3 days ago". A time after today counts as today. */
export function daysAgoInWords(time: number, startOfToday: number) {
  // Rounded, since the day the clocks change is an hour shorter or longer.
  const daysAgo = Math.round((startOfToday - startOfDay(time)) / 86_400_000);
  return relativeDays.format(-Math.max(0, daysAgo), "day");
}

const relativeDays = new Intl.RelativeTimeFormat("en-CA", { numeric: "auto" });
