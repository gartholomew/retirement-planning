import {
  lastPublishedTaxYearOfAccountFigures,
  rrifFactorIn,
  rrspDollarLimitIn,
} from "@/engine/rules/accounts";

/** The yearly figures for one tax year. */
export interface YearlyFigures {
  /** The most a year adds to RRSP room, whatever last year's earned income. */
  rrspDollarLimit: number;
  /** The share of a RRIF's value at the start of the year that must be withdrawn during it. */
  rrifFactor: (ageAtStartOfYear: number) => number;
}

/** The inflation and wage growth assumed in each year, which index yearly figures after their last published year. */
export interface IndexationAssumptions {
  inflation: (year: number) => number;
  wageGrowth: (year: number) => number;
}

/** Every year's yearly figures under one set of indexation assumptions. */
export interface RuleBook {
  yearlyFiguresIn(year: number): YearlyFigures;
}

/**
 * The last tax year whose yearly figures are all published: later years' are estimated. A fixed figure holds until the
 * law changes it, so only figures that grow count.
 */
export const lastPublishedTaxYear = lastPublishedTaxYearOfAccountFigures;

export const ruleBook = (
  indexationAssumptions: IndexationAssumptions,
): RuleBook => ({
  yearlyFiguresIn: (year) => ({
    rrspDollarLimit: rrspDollarLimitIn(year, indexationAssumptions.wageGrowth),
    rrifFactor: rrifFactorIn(year),
  }),
});
