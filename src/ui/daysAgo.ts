import { startOfDay } from "@/ui/startOfDay";

/** How many calendar days ago a time was. A time after today counts as today. */
export function daysAgo(time: number, startOfToday: number) {
  // Rounded, since the day the clocks change is an hour shorter or longer.
  const calendarDaysSince = Math.round(
    (startOfToday - startOfDay(time)) / 86_400_000,
  );
  return Math.max(0, calendarDaysSince);
}

/** How many calendar days ago a time was: "today", "yesterday" or "3 days ago". */
export const daysAgoInWords = (time: number, startOfToday: number) =>
  relativeDays.format(-daysAgo(time, startOfToday), "day");

const relativeDays = new Intl.RelativeTimeFormat("en-CA", { numeric: "auto" });
