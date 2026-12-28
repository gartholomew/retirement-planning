import type { YearMonth } from "@/engine/dates";
import { defaultRuleBook } from "@/engine/rules";

// ITA s.207.01(1) "unused TFSA contribution room" (a) and (b) B and C, 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
/**
 * The most the TFSA dollar limits given to a person by the balance date can add up to: every year's from 2009, or from
 * the year they turned 18 if later, to the balance date's year. A whole year lived outside Canada gives none. Their
 * contribution room can be more, because a year's withdrawals add to the next year's contribution room.
 */
export function maxTotalTfsaDollarLimitsAt(
  balanceDate: YearMonth,
  born: YearMonth,
) {
  const firstTfsaDollarLimitYear = Math.max(2009, born.year + 18);
  let maxTotalTfsaDollarLimits = 0;
  for (let year = firstTfsaDollarLimitYear; year <= balanceDate.year; year++)
    maxTotalTfsaDollarLimits += defaultRuleBook.tfsaDollarLimitIn(year);
  return maxTotalTfsaDollarLimits;
}
