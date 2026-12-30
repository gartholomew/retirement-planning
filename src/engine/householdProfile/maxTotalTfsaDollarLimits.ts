import type { YearMonth } from "@/engine/dates";
import { defaultRuleBook } from "@/engine/ruleBook";

// ITA s.207.01(1) "unused TFSA contribution room" (a) and (b) B and C, 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
/**
 * Every year's TFSA dollar limit added up, from 2009 or the year the person turned 18, whichever is later, to the
 * balance date's year. The person may have been given less than this total, because they get no TFSA dollar limit for a
 * year they lived entirely outside Canada. Their TFSA contribution room can still be higher than the total, because
 * everything they withdraw, growth included, adds to the next year's contribution room.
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
