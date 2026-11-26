import { z } from "@/engine/zod";

export interface YearMonth {
  year: number;
  /** 1 for January to 12 for December. */
  month: number;
}

export const yearMonthSchema = z.strictObject({
  year: z.int(),
  month: z.int().min(1).max(12),
});

export const monthsSinceYearZero = ({ year, month }: YearMonth) =>
  year * 12 + month - 1;

/**
 * The year of a projection's opening year, which runs from the end of the balance date's month to 31 December. A
 * December balance date would leave it empty, so the opening year is then the next whole year.
 */
export const openingYearOf = ({ year, month }: YearMonth) =>
  month === 12 ? year + 1 : year;

/** The months in a projection year: those after the balance date's month in the opening year, and 12 in later years. */
export const projectionYearMonths = (balanceDate: YearMonth, year: number) =>
  year === balanceDate.year ? 12 - balanceDate.month : 12;

/** Age in whole years at the end of `date`'s month. */
export const ageAt = (born: YearMonth, date: YearMonth) =>
  Math.floor((monthsSinceYearZero(date) - monthsSinceYearZero(born)) / 12);
