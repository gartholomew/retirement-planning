export type AccountKind = "rrsp" | "tfsa" | "nonRegistered";
export type PerAccount<T> = Record<AccountKind, T>;

/** What an account holds at the balance date, or at a projection year's end. */
export interface AccountState {
  balance: number;
}

/** A registered account's balance, and the contribution room left in it. */
export interface RegisteredAccountState extends AccountState {
  /** Before 1 January adds the next year's contribution room. */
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
   * Before the year's contributions: 1 January's contribution room, or the contribution room left at the balance date.
   */
  contributionRoom: number;
}

/** Each of a person's accounts in a year. */
export interface AccountYears extends PerAccount<AccountYear> {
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
  rrifMinimum = 0,
}: {
  start: number;
  halfYearGrowth: number;
  /** Left out for a TFSA or a non-registered account, which no law makes a person withdraw from. */
  rrifMinimum?: number;
}) {
  // Subtracting the RRIF minimum first leaves an account that pays all it holds at exactly $0.
  const withdrawableBalance = start * halfYearGrowth - rrifMinimum;
  return {
    /** The most a shortfall can take: what the account holds halfway through the year, less any RRIF minimum. */
    withdrawableBalance,
    finishYear: ({
      contributions,
      shortfallWithdrawal,
    }: SavingAndDrawdown): AccountYear => {
      // Pay is saved at month ends and spending withdrawn at month starts, so this mid-year return runs a little high.
      const end =
        (withdrawableBalance + contributions - shortfallWithdrawal) *
        halfYearGrowth;
      const withdrawals = rrifMinimum + shortfallWithdrawal;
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
