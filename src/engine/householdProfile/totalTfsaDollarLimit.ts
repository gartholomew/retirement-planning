import type { YearMonth } from "@/engine/dates";
import { defaultRuleBook } from "@/engine/rules";

// ITA s.207.01(1) "unused TFSA contribution room" (a) and (b) C, 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
/**
 * The TFSA dollar limits a person has been given by the balance date, added up: every year's from 2009, or from the year
 * they turned 18 if later, to the balance date's year.
 */
export function totalTfsaDollarLimitAt(
  balanceDate: YearMonth,
  born: YearMonth,
) {
  const firstYear = Math.max(2009, born.year + 18);
  let totalTfsaDollarLimit = 0;
  for (let year = firstYear; year <= balanceDate.year; year++)
    totalTfsaDollarLimit += defaultRuleBook.tfsaDollarLimitIn(year);
  return totalTfsaDollarLimit;
}
