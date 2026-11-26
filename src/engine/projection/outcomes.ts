import {
  endInvestmentsTotal,
  investmentsTotal,
  rrspTotal,
  type Investments,
} from "@/engine/projection/investments";
import type { YearRow } from "@/engine/projection/yearRow";

/** The year of the first row with a shortfall the investments couldn't pay. */
export const yearMoneyRunsOut = (years: YearRow[]) =>
  years.find((row) => row.shortfallLeft > 0)?.year ?? null;

export function lowestPoint(years: YearRow[]) {
  let lowest: { amount: number; year: number } | null = null;
  for (const row of years) {
    const { year, priceIndex, retirementStarted } = row;
    if (!retirementStarted) continue;
    const amount = endInvestmentsTotal(row.people) / priceIndex;
    if (!lowest || amount < lowest.amount) lowest = { amount, year };
  }
  return lowest;
}

/** What's left, from the investments at the last death. */
export function whatsLeft(finalInvestments: Investments, years: YearRow[]) {
  // With no projection year, the last death is at the end of the balance date's year, whose prices are today's.
  const lastPriceIndex = years.at(-1)?.priceIndex ?? 1;
  return {
    amount: investmentsTotal(finalInvestments) / lastPriceIndex,
    rrsp: rrspTotal(finalInvestments) / lastPriceIndex,
  };
}
