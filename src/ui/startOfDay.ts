import { useSyncExternalStore } from "react";

/** The midnight a time's day started at, in this browser's time zone. Both are in milliseconds since 1970. */
export const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** The midnight today started at. It's checked each minute, so a page left open overnight follows the date. */
export const useStartOfToday = () =>
  useSyncExternalStore(checkEachMinute, () => startOfDay(Date.now()));

function checkEachMinute(check: () => void) {
  const timer = setInterval(check, 60_000);
  return () => {
    clearInterval(timer);
  };
}
