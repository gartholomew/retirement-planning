import {
  contributionRoomLeftIn,
  eachPartner,
  partnerKeys,
  type HouseholdProfile,
  type Person,
  type PerPartner,
  type RegisteredAccount,
} from "@/engine/householdProfile";
import type { ContributionRoomByAccount } from "@/engine/projection/contributionRoom";
import {
  accountYear,
  eachAccount,
  balanceAtMidYear,
  type AccountKind,
  type AccountYears,
} from "@/engine/projection/investments/accounts";
import { shortfallDrawdown } from "@/engine/projection/investments/drawdown";
import { contributionsFor } from "@/engine/projection/investments/savingOrder";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** What each person's accounts hold, and the contribution room left in their RRSPs and TFSAs. */
export type Investments = PerPartner<{
  rrsp: RegisteredAccountState;
  tfsa: RegisteredAccountState;
  nonRegistered: Pick<Person["nonRegistered"], "balance">;
}>;

/** The investments at the balance date. */
export const openingInvestments = ({ people }: HouseholdProfile): Investments =>
  eachPartner((partnerKey) => {
    const { rrsp, tfsa, nonRegistered } = people[partnerKey];
    return {
      rrsp: openingRegisteredAccount(rrsp),
      tfsa: openingRegisteredAccount(tfsa),
      nonRegistered,
    };
  });

/** Each person's RRIF minimum in a projection year. $0 until the year after the RRIF conversion. */
export const rrifMinimumsOf = (
  investments: Investments,
  projectionYear: ProjectionYear,
) =>
  eachPartner((partnerKey) =>
    projectionYear.rrifMinimum(
      partnerKey,
      investments[partnerKey].rrsp.balance,
    ),
  );

/**
 * A year's RRIF minimums and net cash moved through the investments: each person's year for each account, how much of
 * the shortfall the investments can't pay, and what they hold at the year's end.
 */
export function investmentsYear(
  investments: Investments,
  {
    earnedIncome,
    income,
    rrifMinimum,
    netCash,
  }: {
    earnedIncome: PerPartner<number>;
    /** Each person's earned income and RRIF minimum. */
    income: PerPartner<number>;
    rrifMinimum: PerPartner<number>;
    netCash: number;
  },
  { halfYearGrowth, contributionRoomAdded, hasRrif }: ProjectionYear,
): {
  accountYears: PerPartner<AccountYears>;
  shortfallLeft: number;
  endInvestments: Investments;
} {
  const surplus = Math.max(netCash, 0);
  const shortfall = Math.max(-netCash, 0);
  const contributionRoom = eachPartner((partnerKey) => ({
    rrsp:
      investments[partnerKey].rrsp.contributionRoomLeft +
      contributionRoomAdded[partnerKey].rrsp,
    tfsa:
      investments[partnerKey].tfsa.contributionRoomLeft +
      contributionRoomAdded[partnerKey].tfsa,
  }));
  const contributions = contributionsFor({
    surplus,
    earnedIncome,
    income,
    usableContributionRoom: usableContributionRoomOf(contributionRoom, hasRrif),
  });
  const { shortfallWithdrawals, shortfallLeft } = shortfallDrawdown(
    shortfall,
    balancesAfterRrifMinimums(investments, rrifMinimum, halfYearGrowth),
  );
  // TODO(https://github.com/gartholomew/retirement-planning/issues/67): shortcut: grows a non-registered account like
  // an RRSP or TFSA, so its book value and the share of its growth taxed as interest are ignored; tax that share each
  // year, and the rest as a capital gain on withdrawal.
  const accountYears = eachPartner((partnerKey) => {
    const personAccountYears = eachAccount((kind) =>
      accountYear({
        start: investments[partnerKey][kind].balance,
        rrifMinimum: rrifMinimumFrom(kind, rrifMinimum[partnerKey]),
        contributions: contributions[partnerKey][kind],
        shortfallWithdrawal: shortfallWithdrawals[partnerKey][kind],
        halfYearGrowth,
      }),
    );
    return {
      ...personAccountYears,
      rrsp: {
        ...personAccountYears.rrsp,
        contributionRoom: contributionRoom[partnerKey].rrsp,
      },
      tfsa: {
        ...personAccountYears.tfsa,
        contributionRoom: contributionRoom[partnerKey].tfsa,
      },
    };
  });
  return {
    accountYears,
    shortfallLeft,
    endInvestments: eachPartner((partnerKey) =>
      endAccounts(accountYears[partnerKey]),
    ),
  };
}

/** What every account of both partners holds. */
export const investmentsTotal = (investments: Investments) =>
  total(
    partnerKeys.flatMap((partnerKey) =>
      Object.values(investments[partnerKey]).map(({ balance }) => balance),
    ),
  );

/** What both partners' RRSPs or RRIFs hold. */
export const rrspTotal = (investments: Investments) =>
  total(partnerKeys.map((partnerKey) => investments[partnerKey].rrsp.balance));

/** What every account of both partners holds at the end of a household year. */
export const endInvestmentsTotal = (people: PerPartner<AccountYears>) =>
  investmentsTotal(
    eachPartner((partnerKey) => endAccounts(people[partnerKey])),
  );

/** What an RRSP or TFSA holds, and the contribution room left in it. */
interface RegisteredAccountState {
  balance: number;
  contributionRoomLeft: number;
}

/** What an RRSP or TFSA holds at the balance date, and the contribution room left in it then. */
const openingRegisteredAccount = (
  account: RegisteredAccount,
): RegisteredAccountState => ({
  balance: account.balance,
  contributionRoomLeft: contributionRoomLeftIn(account),
});

/** What a person's accounts hold at the end of a year, and the contribution room left for the next year. */
const endAccounts = ({ rrsp, tfsa, nonRegistered }: AccountYears) => ({
  rrsp: {
    balance: rrsp.end,
    contributionRoomLeft: rrsp.contributionRoom - rrsp.contributions,
  },
  tfsa: {
    balance: tfsa.end,
    // ITA s.207.01(1) "unused TFSA contribution room" B, 2026: a withdrawal is contribution room again the next year.
    // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
    contributionRoomLeft:
      tfsa.contributionRoom - tfsa.contributions + tfsa.withdrawals,
  },
  nonRegistered: { balance: nonRegistered.end },
});

/**
 * The contribution room each person can use. A RRIF takes no contributions, so a person with a RRIF can't use their RRSP
 * contribution room.
 */
const usableContributionRoomOf = (
  contributionRoom: PerPartner<ContributionRoomByAccount>,
  hasRrif: PerPartner<boolean>,
): PerPartner<ContributionRoomByAccount> =>
  eachPartner((partnerKey) => ({
    rrsp: hasRrif[partnerKey] ? 0 : contributionRoom[partnerKey].rrsp,
    tfsa: contributionRoom[partnerKey].tfsa,
  }));

/** What each account holds halfway through the year, once each RRIF has paid its minimum. */
const balancesAfterRrifMinimums = (
  investments: Investments,
  rrifMinimum: PerPartner<number>,
  halfYearGrowth: number,
) =>
  eachPartner((partnerKey) =>
    eachAccount(
      (kind) =>
        balanceAtMidYear(
          investments[partnerKey][kind].balance,
          halfYearGrowth,
        ) - rrifMinimumFrom(kind, rrifMinimum[partnerKey]),
    ),
  );

/** The part of a person's RRIF minimum that this kind of account pays: all of it from the RRIF. */
const rrifMinimumFrom = (kind: AccountKind, rrifMinimum: number) =>
  kind === "rrsp" ? rrifMinimum : 0;

const total = (amounts: number[]) =>
  amounts.reduce((sum, amount) => sum + amount, 0);
