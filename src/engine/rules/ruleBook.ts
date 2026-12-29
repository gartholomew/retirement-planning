import {
  lastPublishedTaxYearOfAccountFigures,
  rrifFactorIn,
  rrspDollarLimitIn,
  tfsaDollarLimitIn,
} from "@/engine/rules/accounts";
import {
  cppContributionRatesIn,
  cppFiguresIn,
  lastPublishedTaxYearOfCppFigures,
  mpeaIn,
  type CppContributionRates,
  type CppFigures,
} from "@/engine/rules/cpp";
import {
  eiFiguresIn,
  lastPublishedTaxYearOfEiFigures,
  type EiFigures,
} from "@/engine/rules/ei";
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
  yearlyFiguresIn(year: number): YearlyFigures;
  /** The CPP figures for any year from 1966, since a pension counts a whole career's earnings. */
  cppFiguresIn(year: number): CppFigures;
  /** What a CPP pension starting in `year`, any after 1998, revalues each past year's earnings to. */
  mpeaIn(year: number): number;
  /** The rates an employee pays CPP contributions at, for any year from 2026. */
  cppContributionRatesIn(year: number): CppContributionRates;
  /** The figures an employee's EI premium is worked out from, for any year from 2026. */
  eiFiguresIn(year: number): EiFigures;
  /**
   * The most a year adds to TFSA contribution room, not counting the year before's withdrawals, for any year from 2009.
   */
  tfsaDollarLimitIn(year: number): number;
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
  cppContributionRatesIn,
  eiFiguresIn: (year) => eiFiguresIn(year, indexationAssumptions.wageGrowth),
  tfsaDollarLimitIn: (year) =>
    tfsaDollarLimitIn(year, indexationAssumptions.inflation),
  federalTaxFiguresIn: memoizeByYear((year) =>
    federalTaxFiguresIn(year, indexationAssumptions.inflation),
  ),
  bcTaxFiguresIn: memoizeByYear((year) =>
    bcTaxFiguresIn(year, indexationAssumptions.inflation),
  ),
});

/**
 * The last tax year whose yearly figures are all published: later years' are estimated. A fixed figure holds until the
 * law changes it, so only figures that grow count. The EI premium rate is set anew each year without growing, but it's
 * published with the maximum insurable earnings, which do grow.
 *
 * @internal
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: tagged @internal, since only tests use
// it; the planner names the last published tax year.
export const lastPublishedTaxYear = Math.min(
  lastPublishedTaxYearOfAccountFigures,
  lastPublishedTaxYearOfCppFigures,
  lastPublishedTaxYearOfEiFigures,
  lastPublishedTaxYearOf(federalIndexationFactors),
  lastPublishedTaxYearOf(bcIndexationFactors),
);

/**
 * `figuresIn`, working out each year's figures only once. Without this, every call would grow each indexed amount again
 * from its base amount's year.
 */
function memoizeByYear<Figures extends object>(
  figuresIn: (year: number) => Figures,
): (year: number) => Figures {
  const figuresByYear = new Map<number, Figures>();
  return (year) => {
    const rememberedFigures = figuresByYear.get(year);
    if (rememberedFigures) return rememberedFigures;
    const figures = figuresIn(year);
    figuresByYear.set(year, figures);
    return figures;
  };
}

/** The yearly figures for one tax year. */
interface YearlyFigures {
  /** The most a year adds to RRSP contribution room, whatever last year's earned income. */
  rrspDollarLimit: number;
  /** The share of a RRIF's value at the start of the year that must be withdrawn during it. */
  rrifFactor: (ageAtStartOfYear: number) => number;
}

/** The inflation and wage growth assumed in each year, which index yearly figures after their last published year. */
interface IndexationAssumptions {
  inflation: Inflation;
  wageGrowth: WageGrowth;
}
