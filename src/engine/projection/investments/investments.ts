import {
  eachPartner,
  partners,
  type HouseholdProfile,
  type Person,
  type PerPartner,
} from "@/engine/householdProfile";
import {
  accountYear,
  eachAccount,
  balanceAtMidYear,
  type AccountKind,
  type AccountYears,
  type PerAccount,
} from "@/engine/projection/investments/accounts";
import { contributionsFor } from "@/engine/projection/investments/savingOrder";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** What each person's accounts hold, and the room left in their RRSPs and TFSAs. */
export type Investments = PerPartner<{
  rrsp: Person["rrsp"];
  tfsa: Person["tfsa"];
  nonRegistered: Pick<Person["nonRegistered"], "balance">;
}>;

/** The investments at the balance date. */
export const openingInvestments = ({ people }: HouseholdProfile): Investments =>
  eachPartner((partner) => {
    const { rrsp, tfsa, nonRegistered } = people[partner];
    return { rrsp, tfsa, nonRegistered };
  });

/**
 * A year's net cash moved through the investments: each person's year for each account, how much of the shortfall
 * the investments can't pay, and what they hold at the year's end.
 */
export function investmentsYear(
  investments: Investments,
  netCash: number,
  pay: PerPartner<number>,
  { halfYearGrowth, roomAdded }: ProjectionYear,
): {
  accountYears: PerPartner<AccountYears>;
  shortfallLeft: number;
  endInvestments: Investments;
} {
  const surplus = Math.max(netCash, 0);
  const shortfall = Math.max(-netCash, 0);
  const room = eachPartner((partner) => ({
    rrsp: investments[partner].rrsp.roomLeft + roomAdded[partner].rrsp,
    tfsa: investments[partner].tfsa.roomLeft + roomAdded[partner].tfsa,
  }));
  const contributions = contributionsFor(surplus, pay, room);
  const { withdrawals, shortfallLeft } = withdrawalsFor(
    shortfall,
    investments,
    halfYearGrowth,
  );
  // TODO(https://github.com/gartholomew/retirement-planning/issues/67): shortcut: grows a non-registered account like
  // an RRSP or TFSA, so its book value and the share of its growth taxed as interest are ignored; tax that share each
  // year, and the rest as a capital gain on withdrawal.
  const accountYears = eachPartner((partner) => {
    const personAccountYears = eachAccount((kind) =>
      accountYear(
        investments[partner][kind].balance,
        contributions[partner][kind],
        withdrawals[partner][kind],
        halfYearGrowth,
      ),
    );
    return {
      ...personAccountYears,
      rrsp: { ...personAccountYears.rrsp, room: room[partner].rrsp },
      tfsa: { ...personAccountYears.tfsa, room: room[partner].tfsa },
    };
  });
  return {
    accountYears,
    shortfallLeft,
    endInvestments: eachPartner((partner) =>
      endAccounts(accountYears[partner]),
    ),
  };
}

/** What every account of both partners holds. */
export const investmentsTotal = (investments: Investments) =>
  total(
    partners.flatMap((partner) =>
      Object.values(investments[partner]).map(({ balance }) => balance),
    ),
  );

/** What both partners' RRSPs hold. */
export const rrspTotal = (investments: Investments) =>
  total(partners.map((partner) => investments[partner].rrsp.balance));

/** What every account of both partners holds at the end of a household year. */
export const endInvestmentsTotal = (people: PerPartner<AccountYears>) =>
  investmentsTotal(eachPartner((partner) => endAccounts(people[partner])));

/** What a person's accounts hold at the end of a year, and the room left for the next year. */
const endAccounts = ({ rrsp, tfsa, nonRegistered }: AccountYears) => ({
  rrsp: { balance: rrsp.end, roomLeft: rrsp.room - rrsp.contributions },
  tfsa: {
    balance: tfsa.end,
    // ITA s.207.01(1) "unused TFSA contribution room" B, 2026: a withdrawal is room again the next year.
    // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
    roomLeft: tfsa.room - tfsa.contributions + tfsa.withdrawals,
  },
  nonRegistered: { balance: nonRegistered.end },
});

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
      investments.first[accountKind].balance +
        investments.second[accountKind].balance,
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
        balanceAtMidYear(
          investments[partner][accountKind].balance,
          halfYearGrowth,
        );
    leftToWithdraw -= householdWithdrawal;
  }
  return { withdrawals, shortfallLeft: leftToWithdraw };
}

// TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: draws down without RRIF minimums; take
// each RRIF minimum before this order.
const drawdownOrder: AccountKind[] = ["nonRegistered", "rrsp", "tfsa"];

const total = (amounts: number[]) =>
  amounts.reduce((sum, amount) => sum + amount, 0);
