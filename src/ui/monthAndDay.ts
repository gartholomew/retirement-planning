/** Writes a date as a month and a day, such as "Dec 2". */
export const monthAndDay = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
});
