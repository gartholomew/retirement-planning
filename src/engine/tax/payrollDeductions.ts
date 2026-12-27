import {
  monthAfterBirthday,
  monthsSinceYearZero,
  type YearMonth,
} from "@/engine/dates";
import type { RuleBook } from "@/engine/rules";

/** What a person pays into CPP and EI out of a year's pay. */
export interface PayrollDeductions {
  baseCppContribution: number;
  firstAdditionalCppContribution: number;
  secondAdditionalCppContribution: number;
  eiPremium: number;
}

/** The payroll deductions that are also credit amounts, federal and BC. */
export type CreditedPayrollDeductions = Pick<
  PayrollDeductions,
  "baseCppContribution" | "eiPremium"
>;

/** The payroll deductions from pay earned evenly over a year, for any year from 2026. */
export function payrollDeductionsFrom(
  pay: number,
  born: YearMonth,
  year: number,
  ruleBook: RuleBook,
): PayrollDeductions {
  const { ympe, yampe, basicExemption } = ruleBook.cppFiguresIn(year);
  const { baseRate, firstAdditionalRate, secondAdditionalRate } =
    ruleBook.cppContributionRatesIn(year);
  const { maximumInsurableEarnings, eiPremiumRate } =
    ruleBook.eiFiguresIn(year);
  const payUpToYmpe = Math.min(pay, ympe);
  const payAboveExemption = Math.max(payUpToYmpe - basicExemption, 0);
  const payAboveYmpe = Math.min(pay, yampe) - payUpToYmpe;
  const pensionableShare = pensionableShareOf(year, born);
  return {
    // CPP Act s.8, 2026: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-8.html
    baseCppContribution: baseRate * payAboveExemption * pensionableShare,
    firstAdditionalCppContribution:
      firstAdditionalRate * payAboveExemption * pensionableShare,
    secondAdditionalCppContribution:
      secondAdditionalRate * payAboveYmpe * pensionableShare,
    // Employment Insurance Act s.67, 2026: https://laws-lois.justice.gc.ca/eng/acts/E-5.6/section-67.html
    eiPremium: eiPremiumRate * Math.min(pay, maximumInsurableEarnings),
  };
}

/**
 * The share of a year's months that CPP contributions are due for: all of them before the year a person turns 70, those up
 * to their birthday's month in that year, and none after it.
 */
// CPP Act s.12(1)(d), 2026: pay after a person reaches 70 doesn't count: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-12.html
// CPP Act s.17, s.17.1 and s.19, 2026: the YMPE, the YAMPE and the basic exemption scale to the months before then:
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-17.html
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-17.1.html
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-19.html
// CPP Act s.2(2), 2026: a person reaches 70 at the start of the month after their birthday: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-2.html
function pensionableShareOf(year: number, born: YearMonth) {
  const monthsUntilCppEnds =
    monthsSinceYearZero(monthAfterBirthday(70, born)) -
    monthsSinceYearZero({ year, month: 1 });
  const pensionableMonths = Math.min(Math.max(monthsUntilCppEnds, 0), 12);
  return pensionableMonths / 12;
}
