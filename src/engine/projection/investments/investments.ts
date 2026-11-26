import { eachPartner, partners, type PerPartner } from "@/engine/schema";
import {
  eachAccount,
  type AccountKind,
  type PerAccount,
} from "@/engine/projection/investments/accounts";

/** Each person's contributions from a year's surplus. */
export function contributionsFor(
  surplus: number,
  pay: PerPartner<number>,
): PerPartner<PerAccount<number>> {
  const totalPay = pay.first + pay.second;
  // shortcut: a surplus goes to non-registered, split by pay; replace with the saving order once room is tracked.
  return eachPartner((partner) => ({
    rrsp: 0,
    tfsa: 0,
    nonRegistered: surplus > 0 ? (surplus * pay[partner]) / totalPay : 0,
  }));
}

/**
 * Each partner's withdrawals to cover a shortfall, in the drawdown order, each kind of account drawn from both
 * partners in proportion to their balances. It also returns how much of the shortfall the investments can't pay.
 * A withdrawal can take what an account holds by mid-year.
 */
export function withdrawalsFor(
  shortfall: number,
  balances: PerPartner<PerAccount<number>>,
  growthToMidYear: number,
): { withdrawals: PerPartner<PerAccount<number>>; shortfallLeft: number } {
  const withdrawals = eachPartner(() => eachAccount(() => 0));
  let leftToWithdraw = shortfall;
  for (const accountKind of drawdownOrder) {
    const householdBalance =
      balances.first[accountKind] + balances.second[accountKind];
    const householdWithdrawal = Math.min(
      leftToWithdraw,
      householdBalance * growthToMidYear,
    );
    if (householdWithdrawal === 0) continue;
    for (const partner of partners)
      withdrawals[partner][accountKind] =
        (householdWithdrawal * balances[partner][accountKind]) /
        householdBalance;
    leftToWithdraw -= householdWithdrawal;
  }
  return { withdrawals, shortfallLeft: leftToWithdraw };
}

// shortcut: no RRIF minimums and no tax on withdrawals; replace with the drawdown strategy once both are modelled.
const drawdownOrder: AccountKind[] = ["nonRegistered", "rrsp", "tfsa"];
