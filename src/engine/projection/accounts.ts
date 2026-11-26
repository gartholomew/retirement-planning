import { eachPartner, type PerPartner } from "@/engine/schema";
import type { Growth } from "@/engine/projection/projectionYear";

export type PerAccount<T> = Record<AccountKind, T>;

/** An account's year: start + contributions + return = end. */
export interface AccountFlows {
  start: number;
  contributions: number;
  return: number;
  end: number;
}

/** An account's year. Contributions land halfway through it. */
export function accountFlows(
  start: number,
  contributions: number,
  growth: Growth,
): AccountFlows {
  const investmentReturn =
    start * (growth.year - 1) + contributions * (growth.toMidYear - 1);
  return {
    start,
    contributions,
    return: investmentReturn,
    end: start + contributions + investmentReturn,
  };
}

/** What each person's accounts hold at the end of a year. */
export const endBalances = (people: PerPartner<PerAccount<AccountFlows>>) =>
  eachPartner((partner) => eachAccount((kind) => people[partner][kind].end));

export const eachAccount = <T>(
  value: (kind: AccountKind) => T,
): PerAccount<T> => ({
  rrsp: value("rrsp"),
  tfsa: value("tfsa"),
  nonRegistered: value("nonRegistered"),
});

type AccountKind = "rrsp" | "tfsa" | "nonRegistered";
