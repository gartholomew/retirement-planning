import type { FederalTaxFigures } from "@/engine/ruleBook";
import { nonRefundableCreditsFrom } from "@/engine/tax/nonRefundableCredits";
import type { PersonTaxFacts } from "@/engine/tax/personTaxFacts";
import { seniorsCreditAmountsFrom } from "@/engine/tax/seniorsCreditAmounts";
import { taxOnBrackets } from "@/engine/tax/taxOnBrackets";

/** A person's federal tax for a year, by line of the return's Step 5. */
export interface FederalTaxLines {
  /** Line 40400: the tax on taxable income. */
  taxBeforeCredits: number;
  creditAmounts: ReturnType<typeof federalCreditAmountsFrom>;
  /** Line 35000: every credit amount at the credit rate. */
  nonRefundableCredits: number;
  /** Line 42000: net federal tax. */
  tax: number;
}

// The 2025 return for BC, Step 5: https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5010-r/5010-r-25e.pdf
export function federalTaxLines(
  taxFacts: PersonTaxFacts,
  figures: FederalTaxFigures,
): FederalTaxLines {
  const taxBeforeCredits = taxOnBrackets(
    taxFacts.taxableIncome,
    figures.taxBrackets,
  );
  const creditAmounts = federalCreditAmountsFrom(taxFacts, figures);
  const nonRefundableCredits = nonRefundableCreditsFrom(
    creditAmounts,
    figures.creditRate,
  );
  return {
    taxBeforeCredits,
    creditAmounts,
    nonRefundableCredits,
    tax: Math.max(taxBeforeCredits - nonRefundableCredits, 0),
  };
}

/** A person's federal credit amounts, in the order of the return's Step 5. */
// TODO(https://github.com/gartholomew/retirement-planning/issues/68): shortcut: counts no spouse amount and no amounts
// transferred from a partner; add them.
function federalCreditAmountsFrom(
  taxFacts: PersonTaxFacts,
  figures: FederalTaxFigures,
) {
  const { baseCppContribution, eiPremium } = taxFacts.payrollDeductions;
  const { ageAmount, pensionIncomeAmount } = seniorsCreditAmountsFrom(
    taxFacts,
    figures,
  );
  return {
    /** Line 30000. */
    basicPersonalAmount: basicPersonalAmountAt(
      taxFacts.netIncome,
      figures.basicPersonalAmountFigures,
    ),
    /** Line 30100. */
    ageAmount,
    // The credit amounts for CPP and EI come from ITA s.118.7, 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.7.html
    /** Line 30800. */
    baseCppContribution,
    /** Line 31200. */
    eiPremium,
    // ITA s.118(10), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
    /** Line 31260. */
    canadaEmploymentAmount: Math.min(
      taxFacts.pay,
      figures.maximumCanadaEmploymentAmount,
    ),
    /** Line 31400. */
    pensionIncomeAmount,
  };
}

// ITA s.118(1.1), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
function basicPersonalAmountAt(
  netIncome: number,
  {
    maximum,
    minimum,
    fullUpToNetIncome,
    minimumFromNetIncome,
  }: FederalTaxFigures["basicPersonalAmountFigures"],
) {
  const fallingRange = minimumFromNetIncome - fullUpToNetIncome;
  const netIncomeIntoRange = Math.min(
    Math.max(netIncome - fullUpToNetIncome, 0),
    fallingRange,
  );
  const shareOfFall = netIncomeIntoRange / fallingRange;
  return maximum - (maximum - minimum) * shareOfFall;
}
