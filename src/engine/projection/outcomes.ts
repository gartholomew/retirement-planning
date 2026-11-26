import { partners, type PerPartner } from "@/engine/schema";
import {
  endBalances,
  type PerAccount,
} from "@/engine/projection/investments/accounts";
import type { Projection, YearRow } from "@/engine/projection/runScenario";

export function lowestPoint(
  years: YearRow[],
  firstRetirementDate: number,
): Projection["lowestPoint"] {
  let lowest: Projection["lowestPoint"] = null;
  for (const row of years) {
    const { year, priceIndex } = row;
    if (year < firstRetirementDate) continue;
    const amount = investments(endBalances(row.people)) / priceIndex;
    if (!lowest || amount < lowest.amount) lowest = { amount, year };
  }
  return lowest;
}

/** What's left, from the balances at the last death. */
export function whatsLeft(
  balances: PerPartner<PerAccount<number>>,
  years: YearRow[],
): Projection["whatsLeft"] {
  // With no projection year, the last death is at the end of the balance date's year, whose prices are today's.
  const lastPriceIndex = years.at(-1)?.priceIndex ?? 1;
  return {
    amount: investments(balances) / lastPriceIndex,
    rrsp:
      total(partners.map((partner) => balances[partner].rrsp)) / lastPriceIndex,
  };
}

/** The household's investments: every account of both partners. */
const investments = (balances: PerPartner<PerAccount<number>>) =>
  total(partners.flatMap((partner) => Object.values(balances[partner])));

const total = (amounts: number[]) =>
  amounts.reduce((sum, amount) => sum + amount, 0);
