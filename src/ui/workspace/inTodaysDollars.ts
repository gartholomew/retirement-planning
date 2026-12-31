import type { ProjectionYear } from "@/engine";

/** Converts a projection year's amount from future dollars to today's dollars. */
export const inTodaysDollars = (
  amount: number,
  { priceIndex }: ProjectionYear,
) => amount / priceIndex;
