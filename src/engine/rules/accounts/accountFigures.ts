import {
  rrifFactors,
  rrspDollarLimits,
  tfsaDollarLimitExceptions,
  tfsaDollarLimitsFromRule,
} from "@/engine/rules/accounts/publishedYearlyFigures";
import { tfsaDollarLimitFromRuleIn } from "@/engine/rules/accounts/tfsaRule";
import { roundHalfUp } from "@/engine/rules/rounding";
import {
  lastPublishedTaxYearOf,
  publishedYearlyFigureIn,
  wageIndexedYearlyFigureIn,
  type Inflation,
  type PublishedYearlyFigures,
  type WageGrowth,
} from "@/engine/rules/yearlyFigures";

const tfsaDollarLimits: PublishedYearlyFigures<number> = new Map([
  ...tfsaDollarLimitsFromRule,
  ...tfsaDollarLimitExceptions,
]);

/**
 * The last tax year whose account figures are all published. RRIF factors hold until the law changes them, so only
 * the RRSP and TFSA dollar limits count.
 */
export const lastPublishedTaxYearOfAccountFigures = Math.min(
  lastPublishedTaxYearOf(rrspDollarLimits),
  lastPublishedTaxYearOf(tfsaDollarLimits),
);

// ITA s.147.1(1) "money purchase limit", 2026: the 2009 limit times the growth in average wages since, rounded to the
// nearest $10, and never below the year before's: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-147.1.html
export const rrspDollarLimitIn = (year: number, wageGrowth: WageGrowth) =>
  wageIndexedYearlyFigureIn(rrspDollarLimits, year, {
    wageGrowth,
    // A year's RRSP dollar limit is the money purchase limit for the year before (ITA s.146(1)), whose average wages
    // are those of the 12 months to 30 June of the year before that.
    wageGrowthLagInYears: 2,
    round: (unroundedRrspDollarLimit) =>
      roundHalfUp(unroundedRrspDollarLimit, 10),
  });

/** The TFSA dollar limit for any year from 2009: as published, then as the TFSA rule gives it. */
export const tfsaDollarLimitIn = (year: number, inflation: Inflation) =>
  year <= lastPublishedTaxYearOf(tfsaDollarLimits)
    ? publishedYearlyFigureIn(tfsaDollarLimits, year)
    : tfsaDollarLimitFromRuleIn(year, inflation);

/** RRIF factors hold until the law changes them, so later years have the last published ones. */
export const rrifFactorIn = (year: number) =>
  fixedYearlyFigureIn(rrifFactors, year);

/** A yearly figure only a change in the law changes: as published, then the last one published. */
const fixedYearlyFigureIn = <T>(
  publishedYearlyFigures: PublishedYearlyFigures<T>,
  year: number,
) =>
  publishedYearlyFigureIn(
    publishedYearlyFigures,
    Math.min(year, lastPublishedTaxYearOf(publishedYearlyFigures)),
  );
