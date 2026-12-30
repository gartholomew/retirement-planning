import {
  endInvestmentsTotal,
  investmentsTotal,
  rrspTotal,
  type Investments,
} from "@/engine/projection/investments";
import type { ProjectionYear } from "@/engine/projection/projectionYear";
import type { RetirementDates } from "@/engine/scenario";

/** The first year with a shortfall the investments couldn't pay. */
export const yearMoneyRunsOut = (years: ProjectionYear[]) =>
  years.find(({ shortfallLeft }) => shortfallLeft > 0)?.year ?? null;

export function lowestPoint(
  years: ProjectionYear[],
  { hasRetirementStartedIn }: RetirementDates,
) {
  let lowest: { amount: number; year: number } | null = null;
  for (const { year, priceIndex, people } of years) {
    if (!hasRetirementStartedIn(year)) continue;
    const amount = endInvestmentsTotal(people) / priceIndex;
    if (!lowest || amount < lowest.amount) lowest = { amount, year };
  }
  return lowest;
}

/** What's left, from the investments at the last death. */
export function whatsLeft(
  finalInvestments: Investments,
  years: ProjectionYear[],
) {
  // With no projection year, the last death is at the end of the balance date's year, whose prices are today's.
  const lastPriceIndex = years.at(-1)?.priceIndex ?? 1;
  return {
    amount: investmentsTotal(finalInvestments) / lastPriceIndex,
    rrsp: rrspTotal(finalInvestments) / lastPriceIndex,
  };
}
