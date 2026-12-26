import {
  eachPartner,
  partners,
  type HouseholdProfile,
  type PerPartner,
} from "@/engine/householdProfile";
import {
  accountYear,
  eachAccount,
  balanceAtMidYear,
  endInvestments,
  type AccountKind,
  type AccountYear,
  type PerAccount,
} from "@/engine/projection/investments/accounts";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** What each person's accounts hold. */
export type Investments = PerPartner<PerAccount<number>>;

/** The investments at the balance date. */
export const openingInvestments = ({ people }: HouseholdProfile): Investments =>
  eachPartner((partner) =>
    eachAccount((kind) => people[partner][kind].balance),
  );

/**
 * A year's net cash moved through the investments: each person's year for each account, how much of the shortfall
 * the investments can't pay, and what they hold at the year's end.
 */
export function investmentsYear(
  investments: Investments,
  netCash: number,
  pay: PerPartner<number>,
  { halfYearGrowth }: ProjectionYear,
): {
  accountYears: PerPartner<PerAccount<AccountYear>>;
  shortfallLeft: number;
  endInvestments: Investments;
} {
  const surplus = Math.max(netCash, 0);
  const shortfall = Math.max(-netCash, 0);
  const contributions = contributionsFor(surplus, pay);
  const { withdrawals, shortfallLeft } = withdrawalsFor(
    shortfall,
    investments,
    halfYearGrowth,
  );
  // TODO(https://github.com/gartholomew/retirement-planning/issues/67): shortcut: grows a non-registered account like
  // an RRSP or TFSA, so its book value and the share of its growth taxed as interest are ignored; tax that share each
  // year, and the rest as a capital gain on withdrawal.
  const accountYears = eachPartner((partner) =>
    eachAccount((kind) =>
      accountYear(
        investments[partner][kind],
        contributions[partner][kind],
        withdrawals[partner][kind],
        halfYearGrowth,
      ),
    ),
  );
  return {
    accountYears,
    shortfallLeft,
    endInvestments: endInvestments(accountYears),
  };
}

/** What every account of both partners holds. */
export const investmentsTotal = (investments: Investments) =>
  total(partners.flatMap((partner) => Object.values(investments[partner])));

/** What both partners' RRSPs hold. */
export const rrspTotal = (investments: Investments) =>
  total(partners.map((partner) => investments[partner].rrsp));

/** What every account of both partners holds at the end of a household year. */
export const endInvestmentsTotal = (
  people: PerPartner<PerAccount<AccountYear>>,
) => investmentsTotal(endInvestments(people));

/** Each person's contributions from a year's surplus. */
function contributionsFor(
  surplus: number,
  pay: PerPartner<number>,
): PerPartner<PerAccount<number>> {
  const totalPay = pay.first + pay.second;
  // TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: a surplus goes to non-registered,
  // split by pay; replace with the saving order.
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
// TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: withdraws only the shortfall, with no
// tax; make each withdrawal big enough to cover its own tax.
function withdrawalsFor(
  shortfall: number,
  investments: Investments,
  halfYearGrowth: number,
): { withdrawals: PerPartner<PerAccount<number>>; shortfallLeft: number } {
  const withdrawals = eachPartner(() => eachAccount(() => 0));
  let leftToWithdraw = shortfall;
  for (const accountKind of drawdownOrder) {
    const householdBalanceAtMidYear = balanceAtMidYear(
      investments.first[accountKind] + investments.second[accountKind],
      halfYearGrowth,
    );
    const householdWithdrawal = Math.min(
      leftToWithdraw,
      householdBalanceAtMidYear,
    );
    if (householdWithdrawal === 0) continue;
    // A share of 1 takes exactly what each account holds, leaving it at $0.
    // A share below 1 never rounds to more than an account holds.
    const shareWithdrawn = householdWithdrawal / householdBalanceAtMidYear;
    for (const partner of partners)
      withdrawals[partner][accountKind] =
        shareWithdrawn *
        balanceAtMidYear(investments[partner][accountKind], halfYearGrowth);
    leftToWithdraw -= householdWithdrawal;
  }
  return { withdrawals, shortfallLeft: leftToWithdraw };
}

// TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: draws down without RRIF minimums; take
// each RRIF minimum before this order.
const drawdownOrder: AccountKind[] = ["nonRegistered", "rrsp", "tfsa"];

const total = (amounts: number[]) =>
  amounts.reduce((sum, amount) => sum + amount, 0);
