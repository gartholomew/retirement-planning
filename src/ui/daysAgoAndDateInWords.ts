import type { HowLongAgo } from "@/storedPlan";
import { daysAgoInWords } from "@/ui/daysAgoInWords";

/** How many days ago something happened, and its date, such as "yesterday (Dec 1, 2026)". */
export const daysAgoAndDateInWords = ({ at, daysAgo }: HowLongAgo) =>
  `${daysAgoInWords(daysAgo)} (${dateFormat.format(at)})`;

const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" });
