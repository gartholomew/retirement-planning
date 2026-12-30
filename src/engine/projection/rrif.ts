import { ageAt, yearlyAmountOverMonths, type YearMonth } from "@/engine/dates";

/**
 * The year a person's RRSP becomes a RRIF, on 1 January: the year they turn 65 or reach their retirement date,
 * whichever is later, and no later than the year they turn 71. Someone already retired has no retirement date still to
 * reach, so their RRSP becomes a RRIF in the year they turn 65.
 */
export function rrifConversionYear(
  born: YearMonth,
  retirementYear: number | null,
) {
  // ITA s.118(7) "pension income", 2026: from 65, what a RRIF pays counts for the pension income amount, and what an
  // RRSP pays doesn't: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
  const yearTurning65 = born.year + 65;
  // ITA s.146(2)(b.4), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
  const yearTurning71 = born.year + 71;
  if (retirementYear === null) return yearTurning65;
  // Waiting for the retirement date keeps RRIF minimums from adding to career pay.
  const yearRetiredAndTurned65 = Math.max(yearTurning65, retirementYear);
  return Math.min(yearRetiredAndTurned65, yearTurning71);
}

/** A person's RRIF minimum in a projection year. $0 until the year after the RRIF conversion. */
export function rrifMinimum({
  startBalance,
  year,
  months,
  born,
  conversionYear,
  rrifFactor,
}: {
  /** The RRIF's value as the projection year starts. */
  startBalance: number;
  year: number;
  /** The projection year's months. The minimum is scaled to them, like every yearly amount in a short opening year. */
  months: number;
  born: YearMonth;
  conversionYear: number;
  rrifFactor: (ageAtStartOfYear: number) => number;
}) {
  // ITA s.146.3(1) "minimum amount", 2026: none in the year the RRIF starts, then its value at the start of the year
  // times the RRIF factor: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.3.html
  if (year <= conversionYear) return 0;
  const ageAtStartOfYear = ageAt(born, { year: year - 1, month: 12 });
  const yearlyMinimum = startBalance * rrifFactor(ageAtStartOfYear);
  return yearlyAmountOverMonths(yearlyMinimum, months);
}
