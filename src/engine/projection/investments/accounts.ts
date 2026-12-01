import { eachPartner, type PerPartner } from "@/engine/householdProfile";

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

/** Contributions and withdrawals land halfway through the year, the average for amounts spread evenly through it. */
export function accountYear(
  start: number,
  contributions: number,
  withdrawals: number,
  halfYearGrowth: number,
): AccountYear {
  // Pay is saved at month ends and spending withdrawn at month starts, so this mid-year return runs a little high.
  const end =
    (balanceAtMidYear(start, halfYearGrowth) + contributions - withdrawals) *
    halfYearGrowth;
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

/** What each person's accounts hold at the end of a year. */
export const endInvestments = (people: PerPartner<PerAccount<AccountYear>>) =>
  eachPartner((partner) => eachAccount((kind) => people[partner][kind].end));

export const eachAccount = <T>(
  value: (kind: AccountKind) => T,
): PerAccount<T> => ({
  rrsp: value("rrsp"),
  tfsa: value("tfsa"),
  nonRegistered: value("nonRegistered"),
});
