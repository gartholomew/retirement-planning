import { ageReachedIn, type YearMonth } from "@/engine/dates";
import type { FederalTaxFigures, RuleBook } from "@/engine/ruleBook";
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
  {
    pay,
    interest,
    capitalGains,
    rrspWithdrawals,
    rrifPayments,
    oas,
    rrspContributions,
  }: PersonTaxReturnAmounts,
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
    rrspWithdrawals +
    rrifPayments +
    oas -
    rrspContributions -
    additionalCppDeduction;
  const oasRecoveryTax = oasRecoveryTaxAt(
    netIncomeBeforeOasRecoveryTax,
    oas,
    federalTaxFigures,
  );
  // ITA s.60(w), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-60.html
  // ITA s.3(f), 2026: deductions never take income below $0: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-3.html
  const netIncome = Math.max(netIncomeBeforeOasRecoveryTax - oasRecoveryTax, 0);
  // TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: takes off no lifetime capital gains
  // exemption; take it off to reach taxable income.
  const taxableIncome = netIncome;
  const taxFacts = {
    netIncome,
    taxableIncome,
    ageAtYearEnd: ageReachedIn(born, year),
    pay,
    rrifPayments,
    payrollDeductions,
  };
  return {
    taxableCapitalGains,
    payrollDeductions,
    additionalCppDeduction,
    oasRecoveryTax,
    netIncome,
    taxableIncome,
    federal: federalTaxLines(taxFacts, federalTaxFigures),
    bc: bcTaxLines(taxFacts, ruleBook.bcTaxFiguresIn(year)),
  };
}

/** What a person's tax return for a year starts from, in that year's dollars: each kind of income, and RRSP contributions. */
interface PersonTaxReturnAmounts {
  /** Line 10100. */
  pay: number;
  /** Line 12100. */
  interest: number;
  /** The whole of the year's gains, less its losses, and never below 0. Half is taxed. */
  capitalGains: number;
  /**
   * Line 12900. An RRSP's withdrawals aren't pension income, so they don't count for the pension income amount at any
   * age.
   */
  // ITA s.146(8), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
  // ITA s.118(7) "pension income", 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
  rrspWithdrawals: number;
  /** Line 11500 from the year the person turns 65, and line 13000 before it. */
  rrifPayments: number;
  /** Line 11300. */
  oas: number;
  /** Line 20800: the RRSP contributions made in the year, all deducted from that year's income. */
  // ITA s.146(5), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
  // Left out: s.146(5) also lets a person deduct a contribution in a later year, or one made in a year's first 60 days in
  // the year before. For someone taxed at a higher rate in that other year, that would save up to 53.5% of the
  // contribution, the highest federal and BC rates together.
  rrspContributions: number;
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
