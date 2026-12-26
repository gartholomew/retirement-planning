export interface PastTime {
  /** Milliseconds since 1970. */
  at: number;
  /** Calendar days, in this browser's time zone. A time after today counts as today. */
  daysAgo: number;
}

/** `at` as seen on the day `now` falls in, both in milliseconds since 1970. */
export function pastTimeOf(at: number, now: number): PastTime {
  // Rounded, since the day the clocks change is an hour shorter or longer.
  const calendarDaysSince = Math.round(
    (startOfDay(now) - startOfDay(at)) / 86_400_000,
  );
  return { at, daysAgo: Math.max(0, calendarDaysSince) };
}

/** The midnight a time's day started at, in this browser's time zone. */
const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);
