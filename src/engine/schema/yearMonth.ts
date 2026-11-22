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

/** Age in whole years at the end of `date`'s month. */
export const ageAt = (born: YearMonth, date: YearMonth) =>
  Math.floor((monthsSinceYearZero(date) - monthsSinceYearZero(born)) / 12);
