import { ageReachedIn, type YearMonth } from "@/engine/dates";
import type { FederalTaxFigures, RuleBook } from "@/engine/rules";
import { bcTaxLines, type BcTaxLines } from "@/engine/tax/bcTaxLines";
import {
  federalTaxLines,
  type FederalTaxLines,
} from "@/engine/tax/federalTaxLines";
import type { NetAndTaxableIncome } from "@/engine/tax/netAndTaxableIncome";
import {
  payrollDeductionsFrom,
  type PayrollDeductions,
} from "@/engine/tax/payrollDeductions";

/** A person's income and the federal and BC tax on it, by line of their return, for any year from 2026. */
export function personTaxLines(
  born: YearMonth,
  { pay, interest, capitalGains, rrifPayments, oas }: PersonIncome,
  year: number,
  ruleBook: RuleBook,
): PersonTaxLines {
  const federalTaxFigures = ruleBook.federalTaxFiguresIn(year);
  const taxableCapitalGains =
    capitalGains * federalTaxFigures.capitalGainsInclusionRate;
  const payrollDeductions = payrollDeductionsFrom(pay, born, year, ruleBook);
  // ITA s.60(e.1), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-60.html
  const additionalCppDeduction =
    payrollDeductions.firstAdditionalCppContribution +
    payrollDeductions.secondAdditionalCppContribution;
  const netIncomeBeforeOasRecoveryTax =
    pay +
    interest +
    taxableCapitalGains +
    rrifPayments +
    oas -
    additionalCppDeduction;
  const oasRecoveryTax = oasRecoveryTaxAt(
    netIncomeBeforeOasRecoveryTax,
    oas,
    federalTaxFigures,
  );
  // ITA s.60(w), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-60.html
  const netIncome = netIncomeBeforeOasRecoveryTax - oasRecoveryTax;
  // TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: takes off no lifetime capital gains
  // exemption; take it off to reach taxable income.
  const taxableIncome = netIncome;
  const income = { netIncome, taxableIncome };
  const ageAndRrifPayments = {
    ageAtYearEnd: ageReachedIn(born, year),
    rrifPayments,
  };
  return {
    taxableCapitalGains,
    payrollDeductions,
    additionalCppDeduction,
    oasRecoveryTax,
    ...income,
    federal: federalTaxLines(
      income,
      { pay, ...payrollDeductions, ...ageAndRrifPayments },
      federalTaxFigures,
    ),
    bc: bcTaxLines(
      income,
      { ...payrollDeductions, ...ageAndRrifPayments },
      ruleBook.bcTaxFiguresIn(year),
    ),
  };
}

/** A person's income for a year, in that year's dollars. */
interface PersonIncome {
  /** Line 10100. */
  pay: number;
  /** Line 12100. */
  interest: number;
  /** The whole of the year's gains, less its losses, and never below 0. Half is taxed. */
  capitalGains: number;
  /** Line 11500 from the year the person turns 65, and line 13000 before it. */
  rrifPayments: number;
  /** Line 11300. */
  oas: number;
}

// The 2025 return for BC, Steps 2 to 5: https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5010-r/5010-r-25e.pdf
/** A person's income and tax for a year, by line of the return. */
interface PersonTaxLines extends NetAndTaxableIncome {
  /** Line 12700. */
  taxableCapitalGains: number;
  payrollDeductions: PayrollDeductions;
  /** Line 22215: the first additional and second additional CPP contributions. */
  additionalCppDeduction: number;
  /** Line 23500, which comes off net income, and line 42200, which adds it to the tax. */
  oasRecoveryTax: number;
  federal: FederalTaxLines;
  bc: BcTaxLines;
}

// ITA s.180.2(1) "adjusted income" and (2), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-180.2.html
const oasRecoveryTaxAt = (
  netIncomeBeforeOasRecoveryTax: number,
  oas: number,
  { oasRecoveryThreshold, oasRecoveryTaxRate }: FederalTaxFigures,
) => {
  const incomeAboveThreshold = Math.max(
    netIncomeBeforeOasRecoveryTax - oasRecoveryThreshold,
    0,
  );
  return Math.min(oasRecoveryTaxRate * incomeAboveThreshold, oas);
};
