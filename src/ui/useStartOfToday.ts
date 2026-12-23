import { useSyncExternalStore } from "react";

/**
 * The midnight today started at, in this browser's time zone, in milliseconds since 1970. It's checked each minute, so a
 * page left open overnight follows the date.
 */
export const useStartOfToday = () =>
  useSyncExternalStore(checkEachMinute, () => new Date().setHours(0, 0, 0, 0));

function checkEachMinute(check: () => void) {
  const timer = setInterval(check, 60_000);
  return () => {
    clearInterval(timer);
  };
}
