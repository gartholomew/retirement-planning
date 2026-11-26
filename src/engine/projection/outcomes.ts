import {
  endInvestmentsTotal,
  investmentsTotal,
  rrspTotal,
  type Investments,
} from "@/engine/projection/investments";
import type { Projection, YearRow } from "@/engine/projection/runScenario";

export function lowestPoint(
  years: YearRow[],
  firstRetirementDate: number,
): Projection["lowestPoint"] {
  let lowest: Projection["lowestPoint"] = null;
  for (const row of years) {
    const { year, priceIndex } = row;
    if (year < firstRetirementDate) continue;
    const amount = endInvestmentsTotal(row.people) / priceIndex;
    if (!lowest || amount < lowest.amount) lowest = { amount, year };
  }
  return lowest;
}

/** What's left, from the investments at the last death. */
export function whatsLeft(
  finalInvestments: Investments,
  years: YearRow[],
): Projection["whatsLeft"] {
  // With no projection year, the last death is at the end of the balance date's year, whose prices are today's.
  const lastPriceIndex = years.at(-1)?.priceIndex ?? 1;
  return {
    amount: investmentsTotal(finalInvestments) / lastPriceIndex,
    rrsp: rrspTotal(finalInvestments) / lastPriceIndex,
  };
}
