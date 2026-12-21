import {
  lastPublishedTaxYearOfAccountFigures,
  rrifFactorIn,
  rrspDollarLimitIn,
} from "@/engine/rules/accounts";

/** The yearly figures for one tax year. */
interface YearlyFigures {
  /** The most a year adds to RRSP room, whatever last year's earned income. */
  rrspDollarLimit: number;
  /** The share of a RRIF's value at the start of the year that must be withdrawn during it. */
  rrifFactor: (ageAtStartOfYear: number) => number;
}

/** The inflation and wage growth assumed in each year, which index yearly figures after their last published year. */
interface IndexationAssumptions {
  inflation: (year: number) => number;
  wageGrowth: (year: number) => number;
}

/**
 * Every year's yearly figures under one set of indexation assumptions.
 *
 * @internal
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: tagged @internal, since only tests use
// it; the projection reads each year's RRSP dollar limit and RRIF factor from the rule book, and the tag comes off.
export interface RuleBook {
  yearlyFiguresIn(year: number): YearlyFigures;
}

/**
 * The last tax year whose yearly figures are all published: later years' are estimated. A fixed figure holds until the
 * law changes it, so only figures that grow count.
 *
 * @internal
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: tagged @internal, since only tests use
// it; the planner names the last published tax year, and the tag comes off.
export const lastPublishedTaxYear = lastPublishedTaxYearOfAccountFigures;

/** @internal */
// TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: tagged @internal, since only tests use
// it; the projection reads each year's RRSP dollar limit and RRIF factor from the rule book, and the tag comes off.
export const ruleBook = (
  indexationAssumptions: IndexationAssumptions,
): RuleBook => ({
  yearlyFiguresIn: (year) => ({
    rrspDollarLimit: rrspDollarLimitIn(year, indexationAssumptions.wageGrowth),
    rrifFactor: rrifFactorIn(year),
  }),
});
