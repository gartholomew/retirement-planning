import type { BcTaxFigures } from "@/engine/rules";
import { creditLeftAt } from "@/engine/tax/creditLeft";
import type { NetAndTaxableIncome } from "@/engine/tax/netAndTaxableIncome";
import type { CreditedPayrollDeductions } from "@/engine/tax/payrollDeductions";
import {
  seniorsCreditAmountsAt,
  type AgeAndRrifPayments,
} from "@/engine/tax/seniorsCreditAmounts";
import { taxOnBrackets } from "@/engine/tax/taxOnBrackets";

/** A person's BC tax for a year, by line of form BC428. */
export interface BcTaxLines {
  /** Part A's result, "British Columbia tax on taxable income". */
  taxBeforeCredits: number;
  /** Line 58040. */
  basicPersonalAmount: number;
  /** Line 58080. */
  ageAmount: number;
  /** Line 58240. */
  baseCppContribution: number;
  /** Line 58300. */
  eiPremium: number;
  /** Line 58360. */
  pensionIncomeAmount: number;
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
  { netIncome, taxableIncome }: NetAndTaxableIncome,
  {
    baseCppContribution,
    eiPremium,
    ageAtYearEnd,
    rrifPayments,
  }: CreditedPayrollDeductions & AgeAndRrifPayments,
  figures: BcTaxFigures,
): BcTaxLines {
  const taxBeforeCredits = taxOnBrackets(taxableIncome, figures.taxBrackets);
  const { basicPersonalAmount } = figures;
  const { ageAmount, pensionIncomeAmount } = seniorsCreditAmountsAt(
    netIncome,
    { ageAtYearEnd, rrifPayments },
    figures,
  );
  // TODO(https://github.com/gartholomew/retirement-planning/issues/68): shortcut: counts no spouse amount and no amounts
  // transferred from a partner; add them.
  // The credits for CPP and EI are the BC Income Tax Act s.4.64's, 2026: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.64
  const nonRefundableCredits =
    (basicPersonalAmount +
      ageAmount +
      baseCppContribution +
      eiPremium +
      pensionIncomeAmount) *
    figures.creditRate;
  // BC Income Tax Act s.4.301, 2026: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.301
  const taxReductionCredit = creditLeftAt(
    netIncome,
    figures.taxReductionCredit,
  );
  return {
    taxBeforeCredits,
    basicPersonalAmount,
    ageAmount,
    baseCppContribution,
    eiPremium,
    pensionIncomeAmount,
    nonRefundableCredits,
    taxReductionCredit,
    tax: Math.max(
      taxBeforeCredits - nonRefundableCredits - taxReductionCredit,
      0,
    ),
  };
}
