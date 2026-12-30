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
 * The calendar year a projection opens in. The opening year runs from the end of the balance date's month to 31
 * December. A December balance date would leave it empty, so the opening year is then the next whole year.
 */
export const openingYearOf = ({ year, month }: YearMonth) =>
  month === 12 ? year + 1 : year;

/** The months in a projection year: those after the balance date's month in the opening year, and 12 in later years. */
export const projectionYearMonths = (balanceDate: YearMonth, year: number) =>
  year === balanceDate.year ? 12 - balanceDate.month : 12;

/** The part of a yearly amount that falls in this many of the year's months, spread evenly over the year. */
export const yearlyAmountOverMonths = (yearlyAmount: number, months: number) =>
  (yearlyAmount * months) / 12;

/** Age in whole years at the end of `date`'s month. */
export const ageAt = (born: YearMonth, date: YearMonth) =>
  Math.floor((monthsSinceYearZero(date) - monthsSinceYearZero(born)) / 12);

/** The month after a person's birthday at `age`. */
export const monthAfterBirthday = (age: number, born: YearMonth): YearMonth =>
  born.month === 12
    ? { year: born.year + age + 1, month: 1 }
    : { year: born.year + age, month: born.month + 1 };

/** The age a person reaches in `year`, whichever month their birthday is in. */
export const ageReachedIn = (born: YearMonth, year: number) => year - born.year;
