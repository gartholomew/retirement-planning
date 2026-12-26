import type { PastTime } from "@/storedPlan";
import { daysAgoInWords } from "@/ui/daysAgoInWords";

/** How many days ago a time was, and its date, such as "yesterday (Dec 1, 2026)". */
export const pastTimeInWords = ({ at, daysAgo }: PastTime) =>
  `${daysAgoInWords(daysAgo)} (${dateFormat.format(at)})`;

const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" });
