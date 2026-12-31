import { yearlyAmountOverMonths } from "@/engine/dates";
import {
  eachPartner,
  partnerKeys,
  type PartnerKey,
  type PerPartner,
} from "@/engine/householdProfile";
import {
  projectInvestments,
  type AccountTaxReturnAmounts,
  type Investments,
} from "@/engine/projection/investments";
import type { ScenarioYear } from "@/engine/projection/scenarioYear";
import { personTaxLines } from "@/engine/tax";

/** A person's taxable income, taxes and payroll deductions over a projection year's months, in future dollars. */
export interface PersonTaxAmounts {
  taxableIncome: number;
  federalTax: number;
  bcTax: number;
  oasRecoveryTax: number;
  payrollDeductions: number;
}

/**
 * Each person's tax amounts for a year. The tax changes what the year contributes to an RRSP, or withdraws from an RRSP
 * or RRIF, and those change the tax. So this looks for the total tax and payroll deductions that, once paid, are also the
 * total owed.
 */
export function householdTax(
  scenarioYear: ScenarioYear,
  investments: Investments,
): PerPartner<PersonTaxAmounts> {
  const guessPaying = (totalPaid: number) =>
    paymentGuess(totalPaid, scenarioYear, investments);
  let previousGuess = guessPaying(0);
  let latestGuess = guessPaying(previousGuess.totalOwed);
  // A dollar more paid never lowers the total owed, and raises it by less than a dollar. So the total is at least what is
  // owed after paying too little, and at most what is owed after paying too much.
  let lowestPossibleTotal = previousGuess.totalOwed;
  let highestPossibleTotal = Infinity;
  while (
    Math.abs(latestGuess.totalOwed - latestGuess.totalPaid) > tenthOfACent
  ) {
    if (latestGuess.totalOwed > latestGuess.totalPaid)
      lowestPossibleTotal = latestGuess.totalOwed;
    else highestPossibleTotal = latestGuess.totalOwed;
    const nextPayment = paymentEqualToTotalOwed(previousGuess, latestGuess);
    previousGuess = latestGuess;
    latestGuess = guessPaying(
      Math.min(
        Math.max(nextPayment, lowestPossibleTotal),
        highestPossibleTotal,
      ),
    );
  }
  return latestGuess.taxAmountsByPerson;
}

/** Both people's tax and payroll deductions. */
export const totalTaxAndPayrollDeductions = (
  taxAmountsByPerson: PerPartner<PersonTaxAmounts>,
) =>
  partnerKeys.reduce((total, partnerKey) => {
    const { federalTax, bcTax, oasRecoveryTax, payrollDeductions } =
      taxAmountsByPerson[partnerKey];
    return total + federalTax + bcTax + oasRecoveryTax + payrollDeductions;
  }, 0);

/** A guess at a year's total tax and payroll deductions, and what the year owes in all if that much is paid. */
interface PaymentGuess {
  totalPaid: number;
  taxAmountsByPerson: PerPartner<PersonTaxAmounts>;
  totalOwed: number;
}

function paymentGuess(
  totalPaid: number,
  scenarioYear: ScenarioYear,
  investments: Investments,
): PaymentGuess {
  const { taxReturnAmounts } = projectInvestments(
    investments,
    scenarioYear,
    totalPaid,
  );
  const taxAmountsByPerson = eachPartner((partnerKey) =>
    personTaxAmounts(partnerKey, scenarioYear, taxReturnAmounts[partnerKey]),
  );
  return {
    totalPaid,
    taxAmountsByPerson,
    totalOwed: totalTaxAndPayrollDeductions(taxAmountsByPerson),
  };
}

/**
 * The payment that would equal the total owed if that total kept rising along the straight line through two guesses. The
 * tax is made of straight lines, so once both guesses are on the line that holds the answer, this is the answer.
 */
function paymentEqualToTotalOwed(
  previousGuess: PaymentGuess,
  latestGuess: PaymentGuess,
) {
  const owedPerDollarPaid =
    (latestGuess.totalOwed - previousGuess.totalOwed) /
    (latestGuess.totalPaid - previousGuess.totalPaid);
  return (
    latestGuess.totalPaid +
    (latestGuess.totalOwed - latestGuess.totalPaid) / (1 - owedPerDollarPaid)
  );
}

/**
 * A person's tax amounts over the year's months. In a short opening year they are the months' share of a whole year's,
 * worked out on every amount at its yearly rate.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/67): shortcut: puts no interest or capital gains on
// the return; add those of the person's non-registered account.
// TODO(https://github.com/gartholomew/retirement-planning/issues/76): shortcut: puts no OAS on the return, so there's no
// OAS recovery tax; add the person's OAS.
function personTaxAmounts(
  partnerKey: PartnerKey,
  { year, months, cashIncome, accountOwners, ruleBook }: ScenarioYear,
  { rrspContributions, rrspWithdrawals, rrifPayments }: AccountTaxReturnAmounts,
): PersonTaxAmounts {
  const { taxableIncome, federal, bc, oasRecoveryTax, payrollDeductions } =
    personTaxLines(
      accountOwners[partnerKey].born,
      {
        pay: wholeYearAmountOf(cashIncome[partnerKey].pay, months),
        interest: 0,
        capitalGains: 0,
        rrspWithdrawals: wholeYearAmountOf(rrspWithdrawals, months),
        rrifPayments: wholeYearAmountOf(rrifPayments, months),
        oas: 0,
        rrspContributions: wholeYearAmountOf(rrspContributions, months),
      },
      year,
      ruleBook,
    );
  return {
    taxableIncome: yearlyAmountOverMonths(taxableIncome, months),
    federalTax: yearlyAmountOverMonths(federal.tax, months),
    bcTax: yearlyAmountOverMonths(bc.tax, months),
    oasRecoveryTax: yearlyAmountOverMonths(oasRecoveryTax, months),
    payrollDeductions: yearlyAmountOverMonths(
      payrollDeductions.baseCppContribution +
        payrollDeductions.firstAdditionalCppContribution +
        payrollDeductions.secondAdditionalCppContribution +
        payrollDeductions.eiPremium,
      months,
    ),
  };
}

/** What an amount paid evenly over this many months comes to in 12 months. */
const wholeYearAmountOf = (amountOverMonths: number, months: number) =>
  (amountOverMonths * 12) / months;

const tenthOfACent = 0.001;
