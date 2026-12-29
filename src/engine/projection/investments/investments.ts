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

/**
 * A year's cash income and costs moved through the investments: each person's RRIF minimum, their year for each
 * account, how much of the shortfall the investments can't pay, and what the investments hold at the year's end.
 */
export function investmentsYear(
  investments: Investments,
  { cashIncome, costs }: { cashIncome: PerPartner<CashIncome>; costs: Costs },
  projectionYear: ProjectionYear,
): {
  rrifMinimum: PerPartner<number>;
  accountYears: PerPartner<AccountYears>;
  shortfallLeft: number;
  endInvestments: Investments;
} {
  const { halfYearGrowth, contributionRoomAdded, rrifConversionDoneByPerson } =
    projectionYear;
  const rrifMinimum = rrifMinimumsOf(investments, projectionYear);
  const cashIncomeAndRrifMinimum = eachPartner(
    (partnerKey) =>
      total(Object.values(cashIncome[partnerKey])) + rrifMinimum[partnerKey],
  );
  // TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: leaves tax and payroll deductions out
  // of the net cash; subtract them.
  const netCash =
    cashIncomeAndRrifMinimum.partnerA +
    cashIncomeAndRrifMinimum.partnerB -
    total(Object.values(costs));
  const surplus = Math.max(netCash, 0);
  const shortfall = Math.max(-netCash, 0);
  const contributionRoom = contributionRoomOf(
    investments,
    contributionRoomAdded,
  );
  const contributions = contributionsFor({
    surplus,
    earnedIncome: eachPartner((partnerKey) => cashIncome[partnerKey].pay),
    cashIncomeAndRrifMinimum,
    usableContributionRoom: usableContributionRoomOf(
      contributionRoom,
      rrifConversionDoneByPerson,
    ),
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
    rrifMinimum,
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

/** A person's cash income in a year, by kind. */
type CashIncome = Record<"pay", number>;

/** The household's costs in a year, by kind. */
type Costs = Record<"spending", number>;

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

/** Each person's RRIF minimum in a projection year. $0 until the year after the RRIF conversion. */
const rrifMinimumsOf = (
  investments: Investments,
  projectionYear: ProjectionYear,
) =>
  eachPartner((partnerKey) =>
    projectionYear.rrifMinimum(
      partnerKey,
      investments[partnerKey].rrsp.balance,
    ),
  );

/** Each person's contribution room before the year's contributions, with what the year adds to it. */
const contributionRoomOf = (
  investments: Investments,
  contributionRoomAdded: PerPartner<ContributionRoomByAccount>,
): PerPartner<ContributionRoomByAccount> =>
  eachPartner((partnerKey) => ({
    rrsp:
      investments[partnerKey].rrsp.contributionRoomLeft +
      contributionRoomAdded[partnerKey].rrsp,
    tfsa:
      investments[partnerKey].tfsa.contributionRoomLeft +
      contributionRoomAdded[partnerKey].tfsa,
  }));

/**
 * The contribution room each person can use. A RRIF takes no contributions, so a person with a RRIF can't use their RRSP
 * contribution room.
 */
const usableContributionRoomOf = (
  contributionRoom: PerPartner<ContributionRoomByAccount>,
  rrifConversionDoneByPerson: PerPartner<boolean>,
): PerPartner<ContributionRoomByAccount> =>
  eachPartner((partnerKey) => ({
    rrsp: rrifConversionDoneByPerson[partnerKey]
      ? 0
      : contributionRoom[partnerKey].rrsp,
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
