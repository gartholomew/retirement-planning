import { total } from "@/engine/projection/investments/total";

export type AccountKind = "rrsp" | "tfsa" | "nonRegistered";
export type PerAccount<T> = Record<AccountKind, T>;

/** What an account holds at the balance date, or at a projection year's end. */
export interface AccountState {
  balance: number;
}

/** A registered account's balance, and the contribution room left in it. */
export interface RegisteredAccountState extends AccountState {
  /**
   * Without any 1 January addition the projection still has to make. Below $0 when contributions have come to more than
   * the contribution room without that addition.
   */
  contributionRoomLeft: number;
}

/** What the year's surplus puts into an account, and what the year's shortfall takes out of it. */
export interface SavingAndDrawdown {
  contributions: number;
  /** Withdrawn to cover a shortfall, beyond the RRIF minimum. */
  shortfallWithdrawal: number;
}

/** In dollars: start + contributions + return − withdrawals = end. */
export interface AccountYear {
  start: number;
  contributions: number;
  return: number;
  withdrawals: number;
  end: number;
}

/** A registered account's year. */
export interface RegisteredAccountYear extends AccountYear {
  /**
   * Before the year's contributions: 1 January's contribution room, or in an opening year that starts later, the
   * contribution room left at the balance date. For an RRSP and a balance date in January or February, that's plus what
   * 1 January added. Below $0 for someone who has contributed more than their contribution room.
   */
  contributionRoom: number;
}

/**
 * What a year of a person's accounts puts on their tax return. A TFSA puts nothing on it: its contributions aren't
 * deducted, and its withdrawals aren't income.
 */
// CRA, "What is a TFSA", 2026: https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account/what.html
// TODO(https://github.com/gartholomew/retirement-planning/issues/67): shortcut: has nothing from the non-registered
// account; add its interest and capital gains.
export interface AccountTaxReturnAmounts {
  rrspContributions: number;
  /** $0 from the year of the RRIF conversion. */
  rrspWithdrawals: number;
  /** $0 until the year of the RRIF conversion. */
  rrifPayments: number;
}

/** One year, for each of a person's accounts. */
export interface PersonAccountYears extends PerAccount<AccountYear> {
  rrsp: RegisteredAccountYear;
  tfsa: RegisteredAccountYear;
}

/**
 * Starts the part of an account's year that every kind of account shares: its growth. Contributions and withdrawals land
 * halfway through the year, the average for amounts spread evenly through it.
 */
export function startAccountYear({
  start,
  halfYearGrowth,
}: {
  start: number;
  halfYearGrowth: number;
}) {
  const balanceAtMidYear = start * halfYearGrowth;
  return {
    /** Before the year's contributions and withdrawals. */
    balanceAtMidYear,
    finishYear: ({
      contributions,
      withdrawalsInOrder,
    }: {
      contributions: number;
      /**
       * Subtracted in this order. It must match the order the withdrawable balance was worked out in, since another
       * order can round differently.
       */
      withdrawalsInOrder: number[];
    }): AccountYear => {
      // Adding the withdrawals together first could round, and leave an account that pays all it holds a tiny fraction
      // of a cent off $0.
      const balanceAfterWithdrawals = withdrawalsInOrder.reduce(
        (balance, withdrawal) => balance - withdrawal,
        balanceAtMidYear,
      );
      // Pay is saved at month ends and spending withdrawn at month starts, so this mid-year return runs a little high.
      const end = (balanceAfterWithdrawals + contributions) * halfYearGrowth;
      const withdrawals = total(withdrawalsInOrder);
      return {
        start,
        contributions,
        return: end - start - contributions + withdrawals,
        withdrawals,
        end,
      };
    },
  };
}

export const eachAccount = <T>(
  value: (kind: AccountKind) => T,
): PerAccount<T> => ({
  rrsp: value("rrsp"),
  tfsa: value("tfsa"),
  nonRegistered: value("nonRegistered"),
});
