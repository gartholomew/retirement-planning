export type AccountKind = "rrsp" | "tfsa" | "nonRegistered";
export type PerAccount<T> = Record<AccountKind, T>;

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

/** Contributions and withdrawals land halfway through the year, the average for amounts spread evenly through it. */
export function accountYear({
  start,
  rrifMinimum,
  contributions,
  shortfallWithdrawal,
  halfYearGrowth,
}: {
  start: number;
  rrifMinimum: number;
  contributions: number;
  /** Withdrawn to cover a shortfall, beyond the RRIF minimum. */
  shortfallWithdrawal: number;
  halfYearGrowth: number;
}): AccountYear {
  // Pay is saved at month ends and spending withdrawn at month starts, so this mid-year return runs a little high.
  // Subtracting the RRIF minimum first leaves an account that pays all it holds at exactly $0.
  const end =
    (balanceAtMidYear(start, halfYearGrowth) -
      rrifMinimum +
      contributions -
      shortfallWithdrawal) *
    halfYearGrowth;
  const withdrawals = rrifMinimum + shortfallWithdrawal;
  return {
    start,
    contributions,
    return: end - start - contributions + withdrawals,
    withdrawals,
    end,
  };
}

/** What an account holds halfway through the year, before that year's contributions and withdrawals land. */
export const balanceAtMidYear = (start: number, halfYearGrowth: number) =>
  start * halfYearGrowth;

export const eachAccount = <T>(
  value: (kind: AccountKind) => T,
): PerAccount<T> => ({
  rrsp: value("rrsp"),
  tfsa: value("tfsa"),
  nonRegistered: value("nonRegistered"),
});
