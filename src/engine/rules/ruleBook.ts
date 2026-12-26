import {
  lastPublishedTaxYearOfAccountFigures,
  rrifFactorIn,
  rrspDollarLimitIn,
  tfsaDollarLimitIn,
} from "@/engine/rules/accounts";
import {
  cppFiguresIn,
  lastPublishedTaxYearOfCppFigures,
  mpeaIn,
  type CppFigures,
} from "@/engine/rules/cpp";
import {
  bcIndexationFactors,
  federalIndexationFactors,
} from "@/engine/rules/indexationFactors";
import {
  bcTaxFiguresIn,
  federalTaxFiguresIn,
  type BcTaxFigures,
  type FederalTaxFigures,
} from "@/engine/rules/tax";
import {
  lastPublishedTaxYearOf,
  type Inflation,
  type WageGrowth,
} from "@/engine/rules/yearlyFigures";

/** Every year's yearly figures under one set of indexation assumptions. */
export interface RuleBook {
  // TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: only tests read these; the projection
  // reads each year's RRSP dollar limit and RRIF factor from the rule book.
  yearlyFiguresIn(year: number): YearlyFigures;
  /** The CPP figures for any year from 1966, since a pension counts a whole career's earnings. */
  cppFiguresIn(year: number): CppFigures;
  /** What a CPP pension starting in `year`, any after 1998, revalues each past year's earnings to. */
  mpeaIn(year: number): number;
  // TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: only tests read it; the projection
  // adds each year's TFSA dollar limit to TFSA room.
  /** The most a year adds to TFSA room, not counting the year before's withdrawals, for any year from 2009. */
  tfsaDollarLimitIn(year: number): number;
  // TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: only tests read these; the projection
  // works out each person's tax from them.
  /** The figures federal tax is worked out from, for any year from 2026. */
  federalTaxFiguresIn(year: number): FederalTaxFigures;
  /** The figures BC tax is worked out from, for any year from 2026. */
  bcTaxFiguresIn(year: number): BcTaxFigures;
}

export const ruleBook = (
  indexationAssumptions: IndexationAssumptions,
): RuleBook => ({
  yearlyFiguresIn: (year) => ({
    rrspDollarLimit: rrspDollarLimitIn(year, indexationAssumptions.wageGrowth),
    rrifFactor: rrifFactorIn(year),
  }),
  cppFiguresIn: (year) => cppFiguresIn(year, indexationAssumptions.wageGrowth),
  mpeaIn: (year) => mpeaIn(year, indexationAssumptions.wageGrowth),
  tfsaDollarLimitIn: (year) =>
    tfsaDollarLimitIn(year, indexationAssumptions.inflation),
  federalTaxFiguresIn: (year) =>
    federalTaxFiguresIn(year, indexationAssumptions.inflation),
  bcTaxFiguresIn: (year) =>
    bcTaxFiguresIn(year, indexationAssumptions.inflation),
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
  lastPublishedTaxYearOf(federalIndexationFactors),
  lastPublishedTaxYearOf(bcIndexationFactors),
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
  inflation: Inflation;
  wageGrowth: WageGrowth;
}
