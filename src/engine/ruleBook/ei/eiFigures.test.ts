import { describe, expect, test } from "vitest";
import { ruleBook } from "@/engine/ruleBook";
import {
  eiPremiumRates,
  maximumInsurableEarnings,
} from "@/engine/ruleBook/ei/publishedYearlyFigures";
import {
  lastPublishedTaxYearOf,
  latestPublishedYearlyFigureIn,
} from "@/engine/ruleBook/yearlyFigures";

const lastPublishedYear = lastPublishedTaxYearOf(maximumInsurableEarnings);
const lastPublishedMaximumInsurableEarnings = latestPublishedYearlyFigureIn(
  maximumInsurableEarnings,
  lastPublishedYear,
);

// Employment Insurance Act s.4: https://laws-lois.justice.gc.ca/eng/acts/E-5.6/section-4.html
describe("the maximum insurable earnings", () => {
  test("grow with the wage growth of the year before", () => {
    // s.4(3): a year's maximum follows average wages in the 12 months to 30 April of the year before.
    // Published maximums are multiples of $100, so doubling leaves nothing to round.
    const wagesDoubleOnlyInLastPublishedYear = ruleBook({
      inflation: () => 0,
      wageGrowth: (year) => (year === lastPublishedYear ? 1 : 0),
    });
    const maximumInsurableEarningsIn = (year: number) =>
      wagesDoubleOnlyInLastPublishedYear.eiFiguresIn(year)
        .maximumInsurableEarnings;
    expect(maximumInsurableEarningsIn(lastPublishedYear)).toBe(
      lastPublishedMaximumInsurableEarnings,
    );
    expect(maximumInsurableEarningsIn(lastPublishedYear + 1)).toBe(
      2 * lastPublishedMaximumInsurableEarnings,
    );
    expect(maximumInsurableEarningsIn(lastPublishedYear + 2)).toBe(
      2 * lastPublishedMaximumInsurableEarnings,
    );
  });

  test("don't grow with prices", () => {
    const pricesDouble = ruleBook({ inflation: () => 1, wageGrowth: () => 0 });
    expect(
      pricesDouble.eiFiguresIn(lastPublishedYear + 1).maximumInsurableEarnings,
    ).toBe(lastPublishedMaximumInsurableEarnings);
  });

  // s.4(4)
  test.each([
    [99, 0],
    [199, 100],
  ])(
    "round a rise of $%i to $%i, down to a multiple of $100",
    (rise, roundedRise) => {
      const wagesRise = ruleBook({
        inflation: () => 0,
        wageGrowth: () => rise / lastPublishedMaximumInsurableEarnings,
      });
      expect(
        wagesRise.eiFiguresIn(lastPublishedYear + 1).maximumInsurableEarnings,
      ).toBe(lastPublishedMaximumInsurableEarnings + roundedRise);
    },
  );
});

describe("the EI premium rate", () => {
  test("stays at the last published year's, whatever wages and prices do", () => {
    const highGrowth = ruleBook({
      inflation: () => 0.5,
      wageGrowth: () => 0.5,
    });
    const lastPublishedRateYear = lastPublishedTaxYearOf(eiPremiumRates);
    expect(
      highGrowth.eiFiguresIn(lastPublishedRateYear + 30).eiPremiumRate,
    ).toBe(
      latestPublishedYearlyFigureIn(eiPremiumRates, lastPublishedRateYear),
    );
  });
});
