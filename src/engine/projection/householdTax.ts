import { yearlyAmountOverMonths } from "@/engine/dates";
import { eachPartner, type PerPartner } from "@/engine/householdProfile";
import type { ScenarioYear } from "@/engine/projection/scenarioYear";
import { personTaxLines } from "@/engine/tax";

/**
 * Each person's payroll deductions over the year's months, in future dollars. In a short opening year they are the
 * months' share of a whole year's, worked out on pay at its yearly rate.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: leaves out tax, and gives
// personTaxLines only a person's pay; give it the rest of their income and their RRSP contributions, and add their tax.
export const householdTax = ({
  year,
  months,
  cashIncome,
  accountOwners,
  ruleBook,
}: ScenarioYear): PerPartner<number> =>
  eachPartner((partnerKey) => {
    const { payrollDeductions } = personTaxLines(
      accountOwners[partnerKey].born,
      {
        pay: wholeYearAmountOf(cashIncome[partnerKey].pay, months),
        interest: 0,
        capitalGains: 0,
        rrspWithdrawals: 0,
        rrifPayments: 0,
        oas: 0,
        rrspContributions: 0,
      },
      year,
      ruleBook,
    );
    return yearlyAmountOverMonths(
      payrollDeductions.baseCppContribution +
        payrollDeductions.firstAdditionalCppContribution +
        payrollDeductions.secondAdditionalCppContribution +
        payrollDeductions.eiPremium,
      months,
    );
  });

/** What an amount paid evenly over this many months comes to in 12 months. */
const wholeYearAmountOf = (amountOverMonths: number, months: number) =>
  (amountOverMonths * 12) / months;
