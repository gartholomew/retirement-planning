import {
  rrifFactors,
  rrspDollarLimits,
  type PublishedYearlyFigures,
} from "@/engine/rules/accounts/publishedYearlyFigures";

/**
 * The last tax year whose account figures are all published. RRIF factors hold until the law changes them, so only
 * the RRSP dollar limit counts.
 */
export const lastPublishedTaxYearOfAccountFigures =
  lastPublishedYearOf(rrspDollarLimits);

// ITA s.147.1(1) "money purchase limit", 2026: the 2009 limit times the growth in average wages since, rounded to the
// nearest $10, and never below the year before's: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-147.1.html
export function rrspDollarLimitIn(
  year: number,
  wageGrowth: (year: number) => number,
) {
  const lastPublishedYear = lastPublishedYearOf(rrspDollarLimits);
  if (year <= lastPublishedYear)
    return publishedYearlyFigureIn(rrspDollarLimits, year);
  // Each year rounds the unrounded amount grown so far, so rounding never builds up. The last published year's
  // unrounded amount isn't published, so its limit, within $5 of it, stands in.
  let unrounded = publishedYearlyFigureIn(rrspDollarLimits, lastPublishedYear);
  let limit = unrounded;
  for (
    let estimatedYear = lastPublishedYear + 1;
    estimatedYear <= year;
    estimatedYear++
  ) {
    // A year's limit is the money purchase limit for the year before (ITA s.146(1)), whose average wages are those of
    // the 12 months to 30 June of the year before that.
    const wageGrowthYear = estimatedYear - 2;
    unrounded *= 1 + wageGrowth(wageGrowthYear);
    limit = Math.max(roundHalfUp(unrounded, 10), limit);
  }
  return limit;
}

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
    Math.min(year, lastPublishedYearOf(publishedYearlyFigures)),
  );

/** `amount` to the nearest multiple of `step`, or the higher one when it's halfway between two. */
const roundHalfUp = (amount: number, step: number) =>
  // Floating point can put an amount meant to be halfway just under it, so it's first rounded to 12 significant digits.
  Math.round(Number((amount / step).toPrecision(12))) * step;

function lastPublishedYearOf(
  publishedYearlyFigures: PublishedYearlyFigures<unknown>,
) {
  return Math.max(...publishedYearlyFigures.keys());
}

function publishedYearlyFigureIn<T>(
  publishedYearlyFigures: PublishedYearlyFigures<T>,
  year: number,
): T {
  const yearlyFigure = publishedYearlyFigures.get(year);
  if (yearlyFigure === undefined)
    throw new RangeError(`No yearly figure is published for ${String(year)}`);
  return yearlyFigure;
}
