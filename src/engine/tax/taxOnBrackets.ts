import type { TaxBracket } from "@/engine/ruleBook";

/** The tax on taxable income before any credit: each tax bracket's rate on the income inside it. */
export const taxOnBrackets = (
  taxableIncome: number,
  taxBrackets: readonly TaxBracket[],
) =>
  taxBrackets.reduce((tax, { threshold, rate }, index) => {
    const nextThreshold = taxBrackets[index + 1]?.threshold ?? Infinity;
    const incomeInBracket = Math.min(taxableIncome, nextThreshold) - threshold;
    return tax + rate * Math.max(incomeInBracket, 0);
  }, 0);
