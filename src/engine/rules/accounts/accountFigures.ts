import {
  lastPublishedTaxYearOf,
  publishedYearlyFigureIn,
  rrifFactors,
  rrspDollarLimits,
  type PublishedYearlyFigures,
} from "@/engine/rules/accounts/publishedYearlyFigures";

/**
 * The last tax year whose account figures are all published. RRIF factors hold until the law changes them, so only
 * the RRSP dollar limit counts.
 */
export const lastPublishedTaxYearOfAccountFigures =
  lastPublishedTaxYearOf(rrspDollarLimits);

export function rrspDollarLimitIn(
  year: number,
  wageGrowth: (year: number) => number,
) {
  return year <= lastPublishedTaxYearOf(rrspDollarLimits)
    ? publishedYearlyFigureIn(rrspDollarLimits, year)
    : estimatedRrspDollarLimitIn(year, wageGrowth);
}

/** RRIF factors hold until the law changes them, so later years have the last published ones. */
export const rrifFactorIn = (year: number) =>
  fixedYearlyFigureIn(rrifFactors, year);

// ITA s.147.1(1) "money purchase limit", 2026: the 2009 limit times the growth in average wages since, rounded to the
// nearest $10, and never below the year before's: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-147.1.html
function estimatedRrspDollarLimitIn(
  year: number,
  wageGrowth: (year: number) => number,
) {
  const lastPublishedRrspDollarLimitYear =
    lastPublishedTaxYearOf(rrspDollarLimits);
  // Each year rounds the unrounded RRSP dollar limit grown so far, so rounding never builds up. The last published
  // year's unrounded RRSP dollar limit isn't published, so its RRSP dollar limit, within $5 of it, stands in.
  let unroundedRrspDollarLimit = publishedYearlyFigureIn(
    rrspDollarLimits,
    lastPublishedRrspDollarLimitYear,
  );
  let rrspDollarLimit = unroundedRrspDollarLimit;
  for (
    let estimatedYear = lastPublishedRrspDollarLimitYear + 1;
    estimatedYear <= year;
    estimatedYear++
  ) {
    // A year's RRSP dollar limit is the money purchase limit for the year before (ITA s.146(1)), whose average wages
    // are those of the 12 months to 30 June of the year before that.
    const wageGrowthYear = estimatedYear - 2;
    unroundedRrspDollarLimit *= 1 + wageGrowth(wageGrowthYear);
    rrspDollarLimit = Math.max(
      roundHalfUp(unroundedRrspDollarLimit, 10),
      rrspDollarLimit,
    );
  }
  return rrspDollarLimit;
}

/** A yearly figure only a change in the law changes: as published, then the last one published. */
const fixedYearlyFigureIn = <T>(
  publishedYearlyFigures: PublishedYearlyFigures<T>,
  year: number,
) =>
  publishedYearlyFigureIn(
    publishedYearlyFigures,
    Math.min(year, lastPublishedTaxYearOf(publishedYearlyFigures)),
  );

/** `amount` to the nearest multiple of `step`, or the higher one when it's halfway between two. */
const roundHalfUp = (amount: number, step: number) =>
  // Floating point can put an amount meant to be halfway just under it, so it's first rounded to 12 significant digits.
  Math.round(Number((amount / step).toPrecision(12))) * step;
