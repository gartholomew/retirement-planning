import { ageAt, type YearMonth } from "@/engine/dates";

/**
 * The share of a person's RRIF, as its value starts the projection year, that they must withdraw during the year. null
 * while it's still an RRSP.
 */
export function rrifMinimumShareIn({
  year,
  months,
  born,
  retirementYear,
  rrifFactor,
}: {
  year: number;
  /** The projection year's months. The minimum is scaled to them, like every yearly amount in a short opening year. */
  months: number;
  born: YearMonth;
  retirementYear: number | null;
  rrifFactor: (ageAtStartOfYear: number) => number;
}): number | null {
  const conversionYear = rrifConversionYear(born, retirementYear);
  if (year < conversionYear) return null;
  // ITA s.146.3(1) "minimum amount", 2026: none in the year the RRIF starts, then its value at the start of the year
  // times the RRIF factor: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.3.html
  if (year === conversionYear) return 0;
  const ageAtStartOfYear = ageAt(born, { year: year - 1, month: 12 });
  return (rrifFactor(ageAtStartOfYear) * months) / 12;
}

/**
 * The year a person's RRSP becomes a RRIF, on 1 January: the year they turn 65 or reach their retirement date,
 * whichever is later, and no later than the year they turn 71. Someone already retired has no retirement date still to
 * reach, so their RRSP becomes a RRIF in the year they turn 65.
 */
function rrifConversionYear(born: YearMonth, retirementYear: number | null) {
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
