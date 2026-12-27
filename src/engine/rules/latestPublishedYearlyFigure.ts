import {
  lastPublishedTaxYearOf,
  publishedYearlyFigureIn,
  type PublishedYearlyFigures,
} from "@/engine/rules/yearlyFigures";

/** The yearly figure published for `year`, or the last one published when `year` is after it. */
export const latestPublishedYearlyFigureIn = <T>(
  publishedYearlyFigures: PublishedYearlyFigures<T>,
  year: number,
) =>
  publishedYearlyFigureIn(
    publishedYearlyFigures,
    Math.min(year, lastPublishedTaxYearOf(publishedYearlyFigures)),
  );
