import {
  contributionRoomLeftIn,
  eachPartner,
  partnerKeys,
  type HouseholdProfile,
  type PartnerKey,
  type PerPartner,
  type RegisteredAccount,
} from "@/engine/householdProfile";
import {
  eachAccount,
  type AccountState,
  type AccountYears,
  type PerAccount,
  type RegisteredAccountState,
} from "@/engine/projection/investments/accounts";
import { shortfallDrawdown } from "@/engine/projection/investments/drawdown";
import { startNonRegisteredYear } from "@/engine/projection/investments/nonRegistered";
import { startRrspYear } from "@/engine/projection/investments/rrsp";
import { contributionsFor } from "@/engine/projection/investments/savingOrder";
import { startTfsaYear } from "@/engine/projection/investments/tfsa";
import type {
  AccountOwner,
  ProjectionYear,
} from "@/engine/projection/projectionYear";

/** What each person's accounts hold, and the contribution room left in their RRSPs and TFSAs. */
export type Investments = PerPartner<{
  rrsp: RegisteredAccountState;
  tfsa: RegisteredAccountState;
  nonRegistered: AccountState;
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
  const startedAccountYears = eachPartner((partnerKey) =>
    startPersonAccountYears(
      investments[partnerKey],
      projectionYear.accountOwnerByPerson[partnerKey],
      projectionYear,
    ),
  );
  const rrifMinimum = eachPartner(
    (partnerKey) => startedAccountYears[partnerKey].rrsp.rrifMinimum,
  );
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
  const contributions = contributionsFor({
    surplus,
    pay: eachPartner((partnerKey) => cashIncome[partnerKey].pay),
    cashIncomeAndRrifMinimum,
    usableContributionRoom: eachPartner((partnerKey) => {
      const { rrsp, tfsa } = startedAccountYears[partnerKey];
      return {
        rrsp: rrsp.usableContributionRoom,
        tfsa: tfsa.usableContributionRoom,
      };
    }),
  });
  const { shortfallWithdrawals, shortfallLeft } = shortfallDrawdown(
    shortfall,
    eachPartner((partnerKey) =>
      eachAccount(
        (kind) => startedAccountYears[partnerKey][kind].withdrawableBalance,
      ),
    ),
  );
  const finishedAccountYears = eachPartner((partnerKey) =>
    finishPersonAccountYears(
      startedAccountYears[partnerKey],
      contributions[partnerKey],
      shortfallWithdrawals[partnerKey],
    ),
  );
  return {
    rrifMinimum,
    accountYears: eachPartner(
      (partnerKey) => finishedAccountYears[partnerKey].accountYears,
    ),
    shortfallLeft,
    endInvestments: eachPartner(
      (partnerKey) => finishedAccountYears[partnerKey].accountsAtYearEnd,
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
  total(
    partnerKeys.flatMap((partnerKey) =>
      Object.values(eachAccount((kind) => people[partnerKey][kind].end)),
    ),
  );

/** A person's cash income in a year, by kind. */
type CashIncome = Record<"pay", number>;

/** The household's costs in a year, by kind. */
type Costs = Record<"spending", number>;

/** What an RRSP or TFSA holds at the balance date, and the contribution room left in it then. */
const openingRegisteredAccount = (
  account: RegisteredAccount,
): RegisteredAccountState => ({
  balance: account.balance,
  contributionRoomLeft: contributionRoomLeftIn(account),
});

/** Starts the year of each of a person's accounts. */
const startPersonAccountYears = (
  { rrsp, tfsa, nonRegistered }: Investments[PartnerKey],
  owner: AccountOwner,
  projectionYear: ProjectionYear,
) => ({
  rrsp: startRrspYear(rrsp, owner, projectionYear),
  tfsa: startTfsaYear(tfsa, projectionYear),
  nonRegistered: startNonRegisteredYear(nonRegistered, projectionYear),
});

/** Finishes the year of each of a person's accounts, with the year's contributions and shortfall withdrawals. */
function finishPersonAccountYears(
  startedAccountYears: ReturnType<typeof startPersonAccountYears>,
  contributions: PerAccount<number>,
  shortfallWithdrawals: PerAccount<number>,
) {
  const savingAndDrawdown = eachAccount((kind) => ({
    contributions: contributions[kind],
    shortfallWithdrawal: shortfallWithdrawals[kind],
  }));
  const rrsp = startedAccountYears.rrsp.finishYear(savingAndDrawdown.rrsp);
  const tfsa = startedAccountYears.tfsa.finishYear(savingAndDrawdown.tfsa);
  const nonRegistered = startedAccountYears.nonRegistered.finishYear(
    savingAndDrawdown.nonRegistered,
  );
  return {
    accountYears: {
      rrsp: rrsp.accountYear,
      tfsa: tfsa.accountYear,
      nonRegistered: nonRegistered.accountYear,
    },
    accountsAtYearEnd: {
      rrsp: rrsp.accountAtYearEnd,
      tfsa: tfsa.accountAtYearEnd,
      nonRegistered: nonRegistered.accountAtYearEnd,
    },
  };
}

const total = (amounts: number[]) =>
  amounts.reduce((sum, amount) => sum + amount, 0);
