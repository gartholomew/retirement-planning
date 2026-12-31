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
  type AccountTaxReturnAmounts,
  type PerAccount,
  type PersonAccountYears,
  type RegisteredAccountState,
} from "@/engine/projection/investments/accounts";
import { shortfallDrawdown } from "@/engine/projection/investments/drawdown";
import { startNonRegisteredYear } from "@/engine/projection/investments/nonRegistered";
import { startRrspYear } from "@/engine/projection/investments/rrsp";
import { contributionsFor } from "@/engine/projection/investments/savingOrder";
import { startTfsaYear } from "@/engine/projection/investments/tfsa";
import { total } from "@/engine/projection/investments/total";
import type {
  AccountOwner,
  ScenarioYear,
} from "@/engine/projection/scenarioYear";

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
 * Moves a year's cash income, costs, tax and payroll deductions through the investments: each person's RRIF minimum,
 * their year for each account and what it puts on their tax return, how much of the shortfall the investments can't pay,
 * and what the investments hold at the year's end.
 */
export function projectInvestments(
  investments: Investments,
  scenarioYear: ScenarioYear,
  taxAndPayrollDeductions: number,
): {
  rrifMinimum: PerPartner<number>;
  accountYears: PerPartner<PersonAccountYears>;
  taxReturnAmounts: PerPartner<AccountTaxReturnAmounts>;
  shortfallLeft: number;
  endInvestments: Investments;
} {
  const { cashIncome, costs, accountOwners } = scenarioYear;
  const startedAccountYears = eachPartner((partnerKey) =>
    startPersonAccountYears(
      investments[partnerKey],
      accountOwners[partnerKey],
      scenarioYear,
    ),
  );
  const rrifMinimum = eachPartner(
    (partnerKey) => startedAccountYears[partnerKey].rrsp.rrifMinimum,
  );
  const cashIncomeAndRrifMinimum = eachPartner(
    (partnerKey) =>
      total(Object.values(cashIncome[partnerKey])) + rrifMinimum[partnerKey],
  );
  const netCash =
    cashIncomeAndRrifMinimum.partnerA +
    cashIncomeAndRrifMinimum.partnerB -
    total(Object.values(costs)) -
    taxAndPayrollDeductions;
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
      (partnerKey) => finishedAccountYears[partnerKey].personAccountYears,
    ),
    taxReturnAmounts: eachPartner(
      (partnerKey) => finishedAccountYears[partnerKey].taxReturnAmounts,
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

/** What every account of both partners holds at the end of a projection year. */
export const endInvestmentsTotal = (people: PerPartner<PersonAccountYears>) =>
  total(
    partnerKeys.flatMap((partnerKey) =>
      Object.values(eachAccount((kind) => people[partnerKey][kind].end)),
    ),
  );

/**
 * What an RRSP or TFSA holds at the balance date, and the contribution room left in it then, without any 1 January
 * addition the CRA doesn't show yet.
 */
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
  scenarioYear: ScenarioYear,
) => ({
  rrsp: startRrspYear(rrsp, owner, scenarioYear),
  tfsa: startTfsaYear(tfsa, scenarioYear),
  nonRegistered: startNonRegisteredYear(nonRegistered, scenarioYear),
});

/** Finishes the year of each of a person's accounts, with the year's contributions and shortfall withdrawals. */
function finishPersonAccountYears(
  startedPersonAccountYears: ReturnType<typeof startPersonAccountYears>,
  contributions: PerAccount<number>,
  shortfallWithdrawals: PerAccount<number>,
) {
  const savingAndDrawdown = eachAccount((kind) => ({
    contributions: contributions[kind],
    shortfallWithdrawal: shortfallWithdrawals[kind],
  }));
  const rrsp = startedPersonAccountYears.rrsp.finishYear(
    savingAndDrawdown.rrsp,
  );
  const tfsa = startedPersonAccountYears.tfsa.finishYear(
    savingAndDrawdown.tfsa,
  );
  const nonRegistered = startedPersonAccountYears.nonRegistered.finishYear(
    savingAndDrawdown.nonRegistered,
  );
  return {
    personAccountYears: {
      rrsp: rrsp.accountYear,
      tfsa: tfsa.accountYear,
      nonRegistered: nonRegistered.accountYear,
    },
    taxReturnAmounts: rrsp.taxReturnAmounts,
    accountsAtYearEnd: {
      rrsp: rrsp.accountAtYearEnd,
      tfsa: tfsa.accountAtYearEnd,
      nonRegistered: nonRegistered.accountAtYearEnd,
    },
  };
}
