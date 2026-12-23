/** A number of calendar days ago in words: "today", "yesterday" or "3 days ago". */
export const daysAgoInWords = (daysAgo: number) =>
  relativeDays.format(-daysAgo, "day");

const relativeDays = new Intl.RelativeTimeFormat("en-CA", { numeric: "auto" });
