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
