import type { NetAndTaxableIncome } from "@/engine/tax/netAndTaxableIncome";
import type { PayrollDeductions } from "@/engine/tax/payrollDeductions";

/**
 * What a person's federal and BC tax lines for a year are worked out from, besides each government's figures. The OAS
 * recovery tax is worked out before them, and has already come off both incomes.
 */
export interface PersonTaxFacts extends NetAndTaxableIncome {
  ageAtYearEnd: number;
  pay: number;
  rrifPayments: number;
  payrollDeductions: PayrollDeductions;
}
