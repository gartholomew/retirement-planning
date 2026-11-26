import { eachPartner, type PerPartner } from "@/engine/schema";
import type { Growth } from "@/engine/projection/projectionYear";

export type PerAccount<T> = Record<AccountKind, T>;

/** In dollars: start + contributions + return = end. */
export interface AccountYear {
  start: number;
  contributions: number;
  return: number;
  end: number;
}

/** Contributions land halfway through the year, the average for contributions spread evenly through it. */
export function accountYear(
  start: number,
  contributions: number,
  growth: Growth,
): AccountYear {
  // Pay saved at month ends earns half a month's return less than at mid-year, so this return runs a little high.
  const end = start * growth.year + contributions * growth.toMidYear;
  return { start, contributions, return: end - start - contributions, end };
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

type AccountKind = "rrsp" | "tfsa" | "nonRegistered";
