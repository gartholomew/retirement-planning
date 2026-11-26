import { eachPartner, type PerPartner } from "@/engine/schema";
import type { Growth } from "@/engine/projection/projectionYear";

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
  growth: Growth,
): AccountYear {
  // Pay is saved at month ends and spending withdrawn at month starts, so this mid-year return runs a little high.
  const end =
    start * growth.year + (contributions - withdrawals) * growth.toMidYear;
  return {
    start,
    contributions,
    return: end - start - contributions + withdrawals,
    withdrawals,
    end,
  };
}

/** What each person's accounts hold at the end of a year. */
export const endBalances = (people: PerPartner<PerAccount<AccountYear>>) =>
  eachPartner((partner) => eachAccount((kind) => people[partner][kind].end));

export const eachAccount = <T>(
  value: (kind: AccountKind) => T,
): PerAccount<T> => ({
  rrsp: value("rrsp"),
  tfsa: value("tfsa"),
  nonRegistered: value("nonRegistered"),
});
