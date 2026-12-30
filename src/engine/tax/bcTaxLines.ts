import type { BcTaxFigures } from "@/engine/ruleBook";
import { creditLeftAt } from "@/engine/tax/creditLeft";
import { nonRefundableCreditsFrom } from "@/engine/tax/nonRefundableCredits";
import type { PersonTaxFacts } from "@/engine/tax/personTaxFacts";
import { seniorsCreditAmountsFrom } from "@/engine/tax/seniorsCreditAmounts";
import { taxOnBrackets } from "@/engine/tax/taxOnBrackets";

/** A person's BC tax for a year, by line of form BC428. */
export interface BcTaxLines {
  /** Part A's result, "British Columbia tax on taxable income". */
  taxBeforeCredits: number;
  creditAmounts: ReturnType<typeof bcCreditAmountsFrom>;
  /** Line 61500: every credit amount at the credit rate. */
  nonRefundableCredits: number;
  /** Part C's "British Columbia tax reduction". It can be more than the tax left to take it off. */
  taxReductionCredit: number;
  /** Line 42800 of the return: BC tax. */
  tax: number;
}

// Form BC428, 2025: https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5010-c/5010-c-25e.pdf
// The BC Income Tax Act s.4.1(2), 2026, rounds the tax on each full tax bracket to the nearest dollar, but BC428 keeps
// its cents: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.1
// This follows BC428, so a dollar more income never lowers the tax.
export function bcTaxLines(
  taxFacts: PersonTaxFacts,
  figures: BcTaxFigures,
): BcTaxLines {
  const taxBeforeCredits = taxOnBrackets(
    taxFacts.taxableIncome,
    figures.taxBrackets,
  );
  const creditAmounts = bcCreditAmountsFrom(taxFacts, figures);
  const nonRefundableCredits = nonRefundableCreditsFrom(
    creditAmounts,
    figures.creditRate,
  );
  // BC Income Tax Act s.4.301, 2026: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.301
  const taxReductionCredit = creditLeftAt(
    taxFacts.netIncome,
    figures.taxReductionCreditFigures,
  );
  return {
    taxBeforeCredits,
    creditAmounts,
    nonRefundableCredits,
    taxReductionCredit,
    tax: Math.max(
      taxBeforeCredits - nonRefundableCredits - taxReductionCredit,
      0,
    ),
  };
}

/** A person's BC credit amounts, in the order of form BC428. */
// TODO(https://github.com/gartholomew/retirement-planning/issues/68): shortcut: counts no spouse amount and no amounts
// transferred from a partner; add them.
function bcCreditAmountsFrom(taxFacts: PersonTaxFacts, figures: BcTaxFigures) {
  const { baseCppContribution, eiPremium } = taxFacts.payrollDeductions;
  const { ageAmount, pensionIncomeAmount } = seniorsCreditAmountsFrom(
    taxFacts,
    figures,
  );
  return {
    /** Line 58040. */
    basicPersonalAmount: figures.basicPersonalAmount,
    /** Line 58080. */
    ageAmount,
    // The credit amounts for CPP and EI come from the BC Income Tax Act s.4.64, 2026: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.64
    /** Line 58240. */
    baseCppContribution,
    /** Line 58300. */
    eiPremium,
    /** Line 58360. */
    pensionIncomeAmount,
  };
}
