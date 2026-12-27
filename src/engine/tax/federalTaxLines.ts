import type { FederalTaxFigures } from "@/engine/rules";
import type { NetAndTaxableIncome } from "@/engine/tax/netAndTaxableIncome";
import type { CreditedPayrollDeductions } from "@/engine/tax/payrollDeductions";
import {
  seniorsCreditAmountsAt,
  type AgeAndRrifPayments,
} from "@/engine/tax/seniorsCreditAmounts";
import { taxOnBrackets } from "@/engine/tax/taxOnBrackets";

/** A person's federal tax for a year, by line of the return's Step 5. */
export interface FederalTaxLines {
  /** Line 40400: the tax on taxable income. */
  taxBeforeCredits: number;
  /** Line 30000. */
  basicPersonalAmount: number;
  /** Line 30100. */
  ageAmount: number;
  /** Line 30800. */
  baseCppContribution: number;
  /** Line 31200. */
  eiPremium: number;
  /** Line 31260. */
  canadaEmploymentAmount: number;
  /** Line 31400. */
  pensionIncomeAmount: number;
  /** Line 35000: every credit amount at the credit rate. */
  nonRefundableCredits: number;
  /** Line 42000: net federal tax. */
  tax: number;
}

// The 2025 return for BC, Step 5: https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5010-r/5010-r-25e.pdf
export function federalTaxLines(
  { netIncome, taxableIncome }: NetAndTaxableIncome,
  {
    pay,
    baseCppContribution,
    eiPremium,
    ageAtYearEnd,
    rrifPayments,
  }: { pay: number } & CreditedPayrollDeductions & AgeAndRrifPayments,
  figures: FederalTaxFigures,
): FederalTaxLines {
  const taxBeforeCredits = taxOnBrackets(taxableIncome, figures.taxBrackets);
  const basicPersonalAmount = basicPersonalAmountAt(
    netIncome,
    figures.basicPersonalAmount,
  );
  const { ageAmount, pensionIncomeAmount } = seniorsCreditAmountsAt(
    netIncome,
    { ageAtYearEnd, rrifPayments },
    figures,
  );
  // ITA s.118(10), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
  const canadaEmploymentAmount = Math.min(
    pay,
    figures.maximumCanadaEmploymentAmount,
  );
  // TODO(https://github.com/gartholomew/retirement-planning/issues/68): shortcut: counts no spouse amount and no amounts
  // transferred from a partner; add them.
  // The credits for CPP and EI are ITA s.118.7's, 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.7.html
  const nonRefundableCredits =
    (basicPersonalAmount +
      ageAmount +
      baseCppContribution +
      eiPremium +
      canadaEmploymentAmount +
      pensionIncomeAmount) *
    figures.creditRate;
  return {
    taxBeforeCredits,
    basicPersonalAmount,
    ageAmount,
    baseCppContribution,
    eiPremium,
    canadaEmploymentAmount,
    pensionIncomeAmount,
    nonRefundableCredits,
    tax: Math.max(taxBeforeCredits - nonRefundableCredits, 0),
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
  }: FederalTaxFigures["basicPersonalAmount"],
) {
  const fallingRange = minimumFromNetIncome - fullUpToNetIncome;
  const netIncomeIntoRange = Math.min(
    Math.max(netIncome - fullUpToNetIncome, 0),
    fallingRange,
  );
  const shareOfFall = netIncomeIntoRange / fallingRange;
  return maximum - (maximum - minimum) * shareOfFall;
}
