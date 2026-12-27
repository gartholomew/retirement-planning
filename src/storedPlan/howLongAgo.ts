/** When something happened, and how many days ago that was. */
export interface HowLongAgo {
  /** Milliseconds since 1970. */
  at: number;
  /** Calendar days, in this browser's time zone. A time after today counts as today. */
  daysAgo: number;
}

/** How long ago `at` was on the day `now` falls in, both in milliseconds since 1970. */
export function howLongAgo(at: number, now: number): HowLongAgo {
  // Rounded, since the day the clocks change is an hour shorter or longer.
  const calendarDaysSince = Math.round(
    (startOfDay(now) - startOfDay(at)) / 86_400_000,
  );
  return { at, daysAgo: Math.max(0, calendarDaysSince) };
}

/** The midnight a time's day started at, in this browser's time zone. */
const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);
