import { cppRetirementPension } from "@/engine/benefits/cppRetirementPension";
import type { YearMonth } from "@/engine/dates";
import { defaultAssumptionValues, ruleBook } from "@/engine/rules";

/**
 * A person's CPP at 65, in dollars a month: the pension their earnings record alone gives, as if it started this
 * January at the age-65 factor.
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
    // The record ends with last year, so a later month would count this year's months as having no earnings.
    start: { year: balanceDate.year, month: 1 },
    startAge: 65,
    // No scenario sets the growth of a year whose figures aren't published yet, so the defaults do.
    ruleBook: ruleBook({
      inflation: () => defaultAssumptionValues.inflation,
      wageGrowth: () => defaultAssumptionValues.wageGrowth,
    }),
  });
  return base + firstAdditional + secondAdditional;
}
