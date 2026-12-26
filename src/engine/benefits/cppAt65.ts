import { cppRetirementPension } from "@/engine/benefits/cppRetirementPension";
import type { YearMonth } from "@/engine/dates";
import { defaultAssumptionValues, ruleBook } from "@/engine/rules";

/**
 * A person's CPP at 65, in dollars a month: the pension their earnings record alone gives, as if it started the month
 * after the balance date at the age-65 factor.
 */
export function cppAt65({
  born,
  earningsRecord,
  balanceDate,
}: {
  born: YearMonth;
  earningsRecord: ReadonlyMap<number, number>;
  balanceDate: YearMonth;
}) {
  const { base, firstAdditional, secondAdditional } = cppRetirementPension({
    born,
    earningsRecord,
    // My Service Canada Account's age-65 estimate, seen in December 2026, starts next month too:
    // https://srv136.services.gc.ca/sc/msca-mdsc/portal-portail/pro/socv-vecc/socv/estimated-benefits?view
    // `readEarningsTable` leaves out the balance date's year, so its months count as having no earnings, as they do in
    // that estimate.
    start: monthAfter(balanceDate),
    startAge: 65,
    // No scenario sets the growth of a year whose figures aren't published yet, so the defaults do.
    ruleBook: ruleBook({
      inflation: () => defaultAssumptionValues.inflation,
      wageGrowth: () => defaultAssumptionValues.wageGrowth,
    }),
  });
  return base + firstAdditional + secondAdditional;
}

const monthAfter = ({ year, month }: YearMonth): YearMonth =>
  month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
