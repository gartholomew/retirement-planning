import type { YearMonth } from "@/engine/dates";

/**
 * The first and last year a person still working can retire: from the year after the balance date's to the year they
 * turn 70. The first is after the last for someone with no year left to retire in.
 */
export const retirementYearLimits = (
  born: YearMonth,
  balanceDate: YearMonth,
) => ({ min: balanceDate.year + 1, max: born.year + 70 });
