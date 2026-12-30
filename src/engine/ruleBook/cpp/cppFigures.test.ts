import { describe, expect, test } from "vitest";
import { ruleBook, type RuleBook } from "@/engine/ruleBook";
import { cppContributionRates } from "@/engine/ruleBook/cpp/publishedContributionRates";
import { ympes } from "@/engine/ruleBook/cpp/publishedYmpes";
import {
  lastPublishedTaxYearOf,
  latestPublishedYearlyFigureIn,
} from "@/engine/ruleBook/yearlyFigures";

const lastPublishedYmpeYear = lastPublishedTaxYearOf(ympes);
const lastPublishedYmpe = latestPublishedYearlyFigureIn(
  ympes,
  lastPublishedYmpeYear,
);
const noGrowth = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });

// CPP Act s.18: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-18.html
describe("the YMPE", () => {
  const ympeAfter = (
    ruleBookUnderTest: RuleBook,
    yearsAfterLastPublishedYear: number,
  ) =>
    ruleBookUnderTest.cppFiguresIn(
      lastPublishedYmpeYear + yearsAfterLastPublishedYear,
    ).ympe;
  const ympeRisingBy = (yearlyRise: number) =>
    ruleBook({
      inflation: () => 0,
      wageGrowth: () => yearlyRise / lastPublishedYmpe,
    });

  test("grows with the wage growth of the year before", () => {
    // s.18(1)(c): a year's YMPE follows average wages in the 12 months to 30 June of the year before.
    // Published YMPEs are multiples of $100, so doubling leaves nothing to round.
    const wagesDoubleOnlyInLastPublishedYear = ruleBook({
      inflation: () => 0,
      wageGrowth: (year) => (year === lastPublishedYmpeYear ? 1 : 0),
    });
    expect(ympeAfter(wagesDoubleOnlyInLastPublishedYear, 0)).toBe(
      lastPublishedYmpe,
    );
    expect(ympeAfter(wagesDoubleOnlyInLastPublishedYear, 1)).toBe(
      2 * lastPublishedYmpe,
    );
    expect(ympeAfter(wagesDoubleOnlyInLastPublishedYear, 2)).toBe(
      2 * lastPublishedYmpe,
    );
  });

  test("doesn't grow with prices", () => {
    const pricesDouble = ruleBook({ inflation: () => 1, wageGrowth: () => 0 });
    expect(ympeAfter(pricesDouble, 1)).toBe(lastPublishedYmpe);
  });

  // s.18(2)
  test.each([
    [99, 0],
    [199, 100],
  ])(
    "rounds a rise of %i dollars to %i dollars, down to a multiple of 100 dollars",
    (ympeRise, roundedYmpeRise) => {
      expect(ympeAfter(ympeRisingBy(ympeRise), 1)).toBe(
        lastPublishedYmpe + roundedYmpeRise,
      );
    },
  );

  // Floating point can put a rise meant to be a multiple of $100 just under it, so several are tried.
  test.each([100, 200, 300, 400, 500, 600, 700, 800, 900, 1_000, 1_100, 1_200])(
    "keeps the whole of a rise of %i dollars, already a multiple of 100 dollars",
    (ympeRise) => {
      expect(ympeAfter(ympeRisingBy(ympeRise), 1)).toBe(
        lastPublishedYmpe + ympeRise,
      );
    },
  );

  // s.18(3)
  test("never falls below the year before's", () => {
    const wagesFall = ruleBook({ inflation: () => 0, wageGrowth: () => -0.1 });
    expect(ympeAfter(wagesFall, 1)).toBe(lastPublishedYmpe);
  });
});

describe("the YAMPE", () => {
  // CRA's table: https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
  test.each([
    [2024, 73_200],
    [2025, 81_200],
    [2026, 85_000],
    [2027, 87_400],
  ])("is the one CRA publishes for %i", (year, yampe) => {
    expect(noGrowth.cppFiguresIn(year).yampe).toBe(yampe);
  });

  test("is the YMPE before 2024, when the second additional part starts", () => {
    const { ympe, yampe } = noGrowth.cppFiguresIn(2023);
    expect(yampe).toBe(ympe);
  });

  test("follows the estimated YMPE after its last published year", () => {
    const wagesDouble = ruleBook({ inflation: () => 0, wageGrowth: () => 1 });
    const firstEstimatedYear = lastPublishedYmpeYear + 1;
    expect(wagesDouble.cppFiguresIn(firstEstimatedYear).yampe).toBeGreaterThan(
      noGrowth.cppFiguresIn(firstEstimatedYear).yampe,
    );
  });
});

describe("the MPEA", () => {
  // CPP Act s.2(1) "Maximum Pensionable Earnings Average": https://laws-lois.justice.gc.ca/eng/acts/C-8/section-2.html
  test("is the average YMPE of its year and the four years before", () => {
    // $64,900, $66,600, $68,500, $71,300 and $74,600
    expect(noGrowth.mpeaIn(2026)).toBe(69_180);
  });
});

describe("the basic exemption", () => {
  // CRA's table: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
  test.each([
    [1966, 600],
    [1974, 700],
    [1975, 700],
    [1995, 3_400],
    [1997, 3_500],
    [2026, 3_500],
  ])("is the one CRA publishes for %i", (year, basicExemption) => {
    expect(noGrowth.cppFiguresIn(year).basicExemption).toBe(basicExemption);
  });
});

describe("the CPP contribution rates", () => {
  test("stay at the last published year's, whatever wages and prices do", () => {
    const highGrowth = ruleBook({
      inflation: () => 0.5,
      wageGrowth: () => 0.5,
    });
    const lastPublishedYear = lastPublishedTaxYearOf(cppContributionRates);
    expect(highGrowth.cppContributionRatesIn(lastPublishedYear + 30)).toEqual(
      cppContributionRates.get(lastPublishedYear),
    );
  });
});
