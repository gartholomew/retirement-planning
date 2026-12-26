import {
  lastPublishedTaxYearOfAccountFigures,
  rrifFactorIn,
  rrspDollarLimitIn,
} from "@/engine/rules/accounts";
import {
  cppFiguresIn,
  lastPublishedTaxYearOfCppFigures,
  mpeaIn,
  type CppFigures,
} from "@/engine/rules/cpp";
import type { WageGrowth } from "@/engine/rules/yearlyFigures";

/**
 * Every year's yearly figures under one set of indexation assumptions.
 *
 * @internal
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: RuleBook and ruleBook are tagged
// @internal, since only tests use them; the projection reads each year's RRSP dollar limit and RRIF factor from the
// rule book.
export interface RuleBook {
  yearlyFiguresIn(year: number): YearlyFigures;
  // TODO(https://github.com/gartholomew/retirement-planning/issues/73): shortcut: only tests read the CPP figures and the
  // MPEA; a person's CPP at 65 reads them.
  /** The CPP figures for any year from 1966, since a pension counts a whole career's earnings. */
  cppFiguresIn(year: number): CppFigures;
  /** What a CPP pension starting in `year`, any after 1998, revalues each past year's earnings to. */
  mpeaIn(year: number): number;
}

/** @internal */
export const ruleBook = (
  indexationAssumptions: IndexationAssumptions,
): RuleBook => ({
  yearlyFiguresIn: (year) => ({
    rrspDollarLimit: rrspDollarLimitIn(year, indexationAssumptions.wageGrowth),
    rrifFactor: rrifFactorIn(year),
  }),
  cppFiguresIn: (year) => cppFiguresIn(year, indexationAssumptions.wageGrowth),
  mpeaIn: (year) => mpeaIn(year, indexationAssumptions.wageGrowth),
});

/**
 * The last tax year whose yearly figures are all published: later years' are estimated. A fixed figure holds until the
 * law changes it, so only figures that grow count.
 *
 * @internal
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: tagged @internal, since only tests use
// it; the planner names the last published tax year.
export const lastPublishedTaxYear = Math.min(
  lastPublishedTaxYearOfAccountFigures,
  lastPublishedTaxYearOfCppFigures,
);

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
  wageGrowth: WageGrowth;
}
