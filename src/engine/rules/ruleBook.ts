import { rrifFactors, rrspDollarLimits } from "@/engine/rules/accounts";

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
export const lastPublishedTaxYear = lastPublishedYearOf(rrspDollarLimits);

export const ruleBook = (assumptions: IndexationAssumptions): RuleBook => ({
  yearlyFiguresIn: (year) => ({
    rrspDollarLimit: rrspDollarLimitIn(year, assumptions),
    rrifFactor: fixedFigureIn(rrifFactors, year),
  }),
});

// ITA s.147.1(1) "money purchase limit", 2026: the 2009 limit times the growth in average wages since, rounded to the
// nearest $10, and never below the year before's: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-147.1.html
function rrspDollarLimitIn(
  year: number,
  { wageGrowth }: IndexationAssumptions,
) {
  const lastPublishedYear = lastPublishedYearOf(rrspDollarLimits);
  if (year <= lastPublishedYear) return publishedIn(rrspDollarLimits, year);
  // Each year rounds the unrounded amount grown so far, so rounding never builds up. The last published year's
  // unrounded amount isn't published, so its limit, within $5 of it, stands in.
  let unrounded = publishedIn(rrspDollarLimits, lastPublishedYear);
  let limit = unrounded;
  for (let next = lastPublishedYear + 1; next <= year; next++) {
    // A year's limit is the money purchase limit for the year before (ITA s.146(1)), whose average wages are those of
    // the 12 months to 30 June of the year before that.
    unrounded *= 1 + wageGrowth(next - 2);
    limit = Math.max(roundHalfUp(unrounded, 10), limit);
  }
  return limit;
}

/** A yearly figure only a change in the law changes: as published, then the last one published. */
const fixedFigureIn = <T>(published: Map<number, T>, year: number) =>
  publishedIn(published, Math.min(year, lastPublishedYearOf(published)));

/** `amount` to the nearest multiple of `step`, or the higher one when it's halfway between two. */
const roundHalfUp = (amount: number, step: number) =>
  // Floating point can put an amount meant to be halfway just under it, so it's first rounded to 12 significant digits.
  Math.round(Number((amount / step).toPrecision(12))) * step;

function lastPublishedYearOf(published: Map<number, unknown>) {
  return Math.max(...published.keys());
}

function publishedIn<T>(published: Map<number, T>, year: number): T {
  const figure = published.get(year);
  if (figure === undefined)
    throw new RangeError(`No yearly figure is published for ${String(year)}`);
  return figure;
}
