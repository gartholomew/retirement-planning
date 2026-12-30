import type { ShrinkingCreditFigures } from "@/engine/ruleBook";

/** What a net income leaves of a shrinking credit, down to $0. */
export function creditLeftAt(
  netIncome: number,
  { maximum, fullUpToNetIncome, reductionRate }: ShrinkingCreditFigures,
) {
  const creditLost = reductionRate * Math.max(netIncome - fullUpToNetIncome, 0);
  return Math.max(maximum - creditLost, 0);
}
