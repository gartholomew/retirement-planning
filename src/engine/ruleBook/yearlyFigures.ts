/** The yearly figures of one kind, such as the RRSP dollar limits, for each tax year they're published for. */
export type PublishedYearlyFigures<T> = ReadonlyMap<number, T>;

export function lastPublishedTaxYearOf(
  publishedYearlyFigures: PublishedYearlyFigures<unknown>,
) {
  const rememberedLastPublishedYear = lastPublishedYearByYearlyFigures.get(
    publishedYearlyFigures,
  );
  if (rememberedLastPublishedYear !== undefined)
    return rememberedLastPublishedYear;
  const lastPublishedYear = Math.max(...publishedYearlyFigures.keys());
  lastPublishedYearByYearlyFigures.set(
    publishedYearlyFigures,
    lastPublishedYear,
  );
  return lastPublishedYear;
}

/** The yearly figure published for `year`, or the last one published when `year` is after it. */
export const latestPublishedYearlyFigureIn = <T>(
  publishedYearlyFigures: PublishedYearlyFigures<T>,
  year: number,
) =>
  publishedYearlyFigureIn(
    publishedYearlyFigures,
    Math.min(year, lastPublishedTaxYearOf(publishedYearlyFigures)),
  );

/** The yearly figure published for `year`, or `estimatedYearlyFigure`'s after the last published year. */
export const publishedOrEstimatedYearlyFigureIn = (
  publishedYearlyFigures: PublishedYearlyFigures<number>,
  year: number,
  estimatedYearlyFigure: () => number,
) =>
  year <= lastPublishedTaxYearOf(publishedYearlyFigures)
    ? publishedYearlyFigureIn(publishedYearlyFigures, year)
    : estimatedYearlyFigure();

/** How much wages grow in each year, as a fraction: 0.031 is 3.1%. */
export type WageGrowth = (year: number) => number;

/** How much prices rise in each year, as a fraction: 0.021 is 2.1%. */
export type Inflation = (year: number) => number;

/**
 * A yearly figure that grows with wages: as published up to its last published year, then grown by each year's wage
 * growth and rounded, never below the year before's.
 */
export function wageIndexedYearlyFigureIn(
  publishedYearlyFigures: PublishedYearlyFigures<number>,
  year: number,
  {
    wageGrowth,
    wageGrowthLagInYears,
    round,
  }: {
    wageGrowth: WageGrowth;
    /** A year's figure grows by the wage growth of this many years before it. */
    wageGrowthLagInYears: number;
    round: (unroundedYearlyFigure: number) => number;
  },
) {
  const lastPublishedYear = lastPublishedTaxYearOf(publishedYearlyFigures);
  if (year <= lastPublishedYear)
    return publishedYearlyFigureIn(publishedYearlyFigures, year);
  // Each year rounds the unrounded yearly figure grown so far, so rounding never builds up. The last published year's
  // unrounded one isn't published, so its published one, normally less than a rounding step away, stands in.
  let unroundedYearlyFigure = publishedYearlyFigureIn(
    publishedYearlyFigures,
    lastPublishedYear,
  );
  let yearlyFigure = unroundedYearlyFigure;
  for (
    let estimatedYear = lastPublishedYear + 1;
    estimatedYear <= year;
    estimatedYear++
  ) {
    unroundedYearlyFigure *=
      1 + wageGrowth(estimatedYear - wageGrowthLagInYears);
    yearlyFigure = Math.max(round(unroundedYearlyFigure), yearlyFigure);
  }
  return yearlyFigure;
}

/** An amount as the law sets it for one year, which later years' indexation starts from. */
export interface BaseAmount {
  amount: number;
  year: number;
}

/**
 * An amount that grows with prices, before any rounding, for any year from its base amount's: the base amount that
 * year, then grown by each year's indexation factor.
 */
export function priceIndexedAmountIn(
  year: number,
  {
    baseAmount,
    indexationFactors,
    inflation,
  }: {
    baseAmount: BaseAmount;
    /** The jurisdiction's official ones, for every year after the base amount's up to the last published. */
    indexationFactors: PublishedYearlyFigures<number>;
    inflation: Inflation;
  },
) {
  let { amount } = baseAmount;
  for (
    let indexedYear = baseAmount.year + 1;
    indexedYear <= year;
    indexedYear++
  )
    amount *= 1 + indexationFactorIn(indexedYear, indexationFactors, inflation);
  return amount;
}

// ITA s.117.1(1), 2026: a year's factor compares prices in the 12 months to 30 September of the year before with the
// 12 months before those, so it follows the year before's inflation: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
// BC Income Tax Act s.4.52(2), 2026: a year's BC factor compares BC's prices over the same months: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.52
// The law rounds an official factor to the nearest 0.1%. Assumed inflation isn't rounded, since one assumed for every
// year would then be rounded the same way every year, and the difference would build up.
const indexationFactorIn = (
  year: number,
  indexationFactors: PublishedYearlyFigures<number>,
  inflation: Inflation,
) =>
  publishedOrEstimatedYearlyFigureIn(indexationFactors, year, () =>
    inflation(year - 1),
  );

/** The yearly figure published for `year`. It throws for a year with none. */
function publishedYearlyFigureIn<T>(
  publishedYearlyFigures: PublishedYearlyFigures<T>,
  year: number,
): T {
  const yearlyFigure = publishedYearlyFigures.get(year);
  if (yearlyFigure === undefined)
    throw new RangeError(`No yearly figure is published for ${String(year)}`);
  return yearlyFigure;
}

/**
 * Each set of yearly figures' last published tax year, once `lastPublishedTaxYearOf` has found it. Finding it reads
 * every year in the set, and a projection asks for the same sets' many times. A set never changes once it's built, so
 * its last published tax year doesn't either.
 */
const lastPublishedYearByYearlyFigures = new WeakMap<
  PublishedYearlyFigures<unknown>,
  number
>();
