import {
  eiPremiumRates,
  maximumInsurableEarnings,
} from "@/engine/rules/ei/publishedYearlyFigures";
import { latestPublishedYearlyFigureIn } from "@/engine/rules/latestPublishedYearlyFigure";
import { roundDown } from "@/engine/rules/rounding";
import {
  lastPublishedTaxYearOf,
  wageIndexedYearlyFigureIn,
  type WageGrowth,
} from "@/engine/rules/yearlyFigures";

/** The figures an employee's EI premium is worked out from. */
export interface EiFigures {
  /** The most of a year's pay that EI premiums are charged on. */
  maximumInsurableEarnings: number;
  eiPremiumRate: number;
}

/** The last tax year whose EI figures are all published. The premium rate comes out with the maximum. */
export const lastPublishedTaxYearOfEiFigures = lastPublishedTaxYearOf(
  maximumInsurableEarnings,
);

/** The EI figures for any year from 2026. */
export const eiFiguresIn = (
  year: number,
  wageGrowth: WageGrowth,
): EiFigures => ({
  maximumInsurableEarnings: maximumInsurableEarningsIn(year, wageGrowth),
  eiPremiumRate: latestPublishedYearlyFigureIn(eiPremiumRates, year),
});

// Employment Insurance Act s.4(3) and (4), 2026: the year before's unrounded maximum times the growth in average wages,
// rounded down to $100: https://laws-lois.justice.gc.ca/eng/acts/E-5.6/section-4.html
// The law lets the maximum fall below the year before's, and wageIndexedYearlyFigureIn doesn't. That changes nothing,
// since assumed wage growth is never below 0%.
const maximumInsurableEarningsIn = (year: number, wageGrowth: WageGrowth) =>
  wageIndexedYearlyFigureIn(maximumInsurableEarnings, year, {
    wageGrowth,
    // A year's maximum follows average wages in the 12 months to 30 April of the year before.
    wageGrowthLagInYears: 1,
    round: (unroundedMaximumInsurableEarnings) =>
      roundDown(unroundedMaximumInsurableEarnings, 100),
  });
