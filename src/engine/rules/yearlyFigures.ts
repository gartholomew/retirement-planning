/** The yearly figures of one kind, such as the RRSP dollar limits, for each tax year they're published for. */
export type PublishedYearlyFigures<T> = ReadonlyMap<number, T>;

export function lastPublishedTaxYearOf(
  publishedYearlyFigures: PublishedYearlyFigures<unknown>,
) {
  return Math.max(...publishedYearlyFigures.keys());
}

/** The yearly figure published for `year`. It throws for a year with none. */
export function publishedYearlyFigureIn<T>(
  publishedYearlyFigures: PublishedYearlyFigures<T>,
  year: number,
): T {
  const yearlyFigure = publishedYearlyFigures.get(year);
  if (yearlyFigure === undefined)
    throw new RangeError(`No yearly figure is published for ${String(year)}`);
  return yearlyFigure;
}

/** How much wages grow in each year, as a fraction: 0.031 is 3.1%. */
export type WageGrowth = (year: number) => number;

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
