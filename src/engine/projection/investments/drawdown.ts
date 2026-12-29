import {
  eachPartner,
  partnerKeys,
  type PerPartner,
} from "@/engine/householdProfile";
import {
  eachAccount,
  type AccountKind,
  type PerAccount,
} from "@/engine/projection/investments/accounts";

/**
 * A shortfall drawn from the balances in the drawdown strategy's order, each kind of account from both partners in
 * proportion to their balances: each person's withdrawals, and how much of the shortfall the balances can't pay.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: withdraws only the shortfall, with no
// tax; make each withdrawal big enough to cover its own tax.
export function shortfallDrawdown(
  shortfall: number,
  balances: PerPartner<PerAccount<number>>,
): {
  shortfallWithdrawals: PerPartner<PerAccount<number>>;
  shortfallLeft: number;
} {
  const shortfallWithdrawals = eachPartner(() => eachAccount(() => 0));
  let leftToWithdraw = shortfall;
  for (const accountKind of drawdownOrder) {
    const householdBalance =
      balances.partnerA[accountKind] + balances.partnerB[accountKind];
    const householdWithdrawal = Math.min(leftToWithdraw, householdBalance);
    if (householdWithdrawal === 0) continue;
    // A share of 1 takes exactly what each account holds, leaving it at $0.
    // A share below 1 never rounds to more than an account holds.
    const shareWithdrawn = householdWithdrawal / householdBalance;
    for (const partnerKey of partnerKeys) {
      const balance = balances[partnerKey][accountKind];
      shortfallWithdrawals[partnerKey][accountKind] = shareWithdrawn * balance;
    }
    leftToWithdraw -= householdWithdrawal;
  }
  return { shortfallWithdrawals, shortfallLeft: leftToWithdraw };
}

const drawdownOrder: AccountKind[] = ["nonRegistered", "rrsp", "tfsa"];
