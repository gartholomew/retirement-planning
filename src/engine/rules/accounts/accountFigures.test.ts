import { describe, expect, test } from "vitest";
import {
  rrifFactors,
  rrspDollarLimits,
} from "@/engine/rules/accounts/publishedYearlyFigures";
import { ruleBook, type RuleBook } from "@/engine/rules/ruleBook";

describe("the RRSP dollar limit", () => {
  const lastPublishedYear = Math.max(...rrspDollarLimits.keys());
  const lastPublishedLimit = rrspDollarLimits.get(lastPublishedYear) ?? 0;
  /** The RRSP dollar limit `years` after its last published year. */
  const rrspDollarLimitAfter = (ruleBookUnderTest: RuleBook, years: number) =>
    ruleBookUnderTest.yearlyFiguresIn(lastPublishedYear + years)
      .rrspDollarLimit;

  test.each([...rrspDollarLimits])(
    "is the published one in %i",
    (year, limit) => {
      // Growth this high would show a limit grown from the year before.
      const highGrowth = ruleBook({
        inflation: () => 0.5,
        wageGrowth: () => 0.5,
      });
      expect(highGrowth.yearlyFiguresIn(year).rrspDollarLimit).toBe(limit);
    },
  );

  test("grows with wages after its last published year", () => {
    // With no inflation, a limit that grew with prices would stay where it was. Published limits are multiples of $10,
    // so doubling leaves nothing to round.
    const wagesDouble = ruleBook({ inflation: () => 0, wageGrowth: () => 1 });
    expect(rrspDollarLimitAfter(wagesDouble, 1)).toBe(2 * lastPublishedLimit);
    expect(rrspDollarLimitAfter(wagesDouble, 2)).toBe(4 * lastPublishedLimit);
  });

  test("grows with the wage growth of two years before", () => {
    // ITA s.146(1) and s.147.1(1): a year's limit follows average wages in the 12 months to 30 June two years before.
    const wagesDoubleOnlyTwoYearsBeforeTheFirstEstimate = ruleBook({
      inflation: () => 0,
      wageGrowth: (year) => (year === lastPublishedYear - 1 ? 1 : 0),
    });
    expect(
      rrspDollarLimitAfter(wagesDoubleOnlyTwoYearsBeforeTheFirstEstimate, 1),
    ).toBe(2 * lastPublishedLimit);
    expect(
      rrspDollarLimitAfter(wagesDoubleOnlyTwoYearsBeforeTheFirstEstimate, 2),
    ).toBe(2 * lastPublishedLimit);
  });

  // ITA s.147.1(1): https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-147.1.html. Published limits are multiples
  // of $10, so a rise under $5 rounds away and one over $5 rounds up to the next $10.
  test.each([
    [4, 0],
    [6, 10],
  ])(
    "rounds a rise of $%i to $%i, to the nearest ten dollars",
    (rise, roundedRise) => {
      const growthAddingTheRise = ruleBook({
        inflation: () => 0,
        wageGrowth: () => rise / lastPublishedLimit,
      });
      expect(rrspDollarLimitAfter(growthAddingTheRise, 1)).toBe(
        lastPublishedLimit + roundedRise,
      );
    },
  );

  // Floating point can put a rise meant to be halfway just under it, so every halfway rise under $100 is tried.
  test.each([5, 15, 25, 35, 45, 55, 65, 75, 85, 95])(
    "rounds a rise of $%i, halfway between two multiples of ten dollars, up",
    (rise) => {
      const growthAddingTheRise = ruleBook({
        inflation: () => 0,
        wageGrowth: () => rise / lastPublishedLimit,
      });
      expect(rrspDollarLimitAfter(growthAddingTheRise, 1)).toBe(
        lastPublishedLimit + rise + 5,
      );
    },
  );

  test("grows from the year before's unrounded amount, so rounding never builds up", () => {
    // A rise of $4 a year rounds away in the first year, but not once a second year brings it to $8.
    const fourDollarsAYear = ruleBook({
      inflation: () => 0,
      wageGrowth: () => 4 / lastPublishedLimit,
    });
    expect(rrspDollarLimitAfter(fourDollarsAYear, 1)).toBe(lastPublishedLimit);
    expect(rrspDollarLimitAfter(fourDollarsAYear, 2)).toBe(
      lastPublishedLimit + 10,
    );
  });

  test("never falls below the year before's", () => {
    // Wages 10% lower, then 5% higher, are still below where they were. The first estimated limit follows the wage
    // growth of two years before it.
    const wagesFallThenRise = ruleBook({
      inflation: () => 0,
      wageGrowth: (year) => (year === lastPublishedYear - 1 ? -0.1 : 0.05),
    });
    expect(rrspDollarLimitAfter(wagesFallThenRise, 1)).toBe(lastPublishedLimit);
    expect(rrspDollarLimitAfter(wagesFallThenRise, 2)).toBe(lastPublishedLimit);
  });
});

// Income Tax Regulations s.7308(4), 2026: https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.%2C_c._945/section-7308.html
describe("the RRIF factor", () => {
  const lastPublishedYear = Math.max(...rrifFactors.keys());
  const noGrowth = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });
  const { rrifFactor } = noGrowth.yearlyFiguresIn(lastPublishedYear);

  // s.7308(4): 1 ÷ (90 − age) under 71, so 1 ÷ 25 at 65 and 1 ÷ 20 at 70.
  test.each([
    [65, 0.04],
    [70, 0.05],
  ])("is 1 ÷ (90 − age) at %i, under 71", (age, factor) => {
    expect(rrifFactor(age)).toBe(factor);
  });

  test("is from s.7308(4)'s table at 71", () => {
    // The formula would give 1 ÷ 19 at 71, which the table doesn't.
    expect(rrifFactor(71)).not.toBe(1 / (90 - 71));
  });

  test("is 95's at any older age", () => {
    // s.7308(4) gives one factor for 95 or older.
    expect(rrifFactor(100)).toBe(rrifFactor(95));
  });

  test("stays the last published one after its last published year", () => {
    // Growth this high would show a factor that grew. One age is under 71 and one is from the table.
    const tenPercentGrowth = ruleBook({
      inflation: () => 0.1,
      wageGrowth: () => 0.1,
    });
    const { rrifFactor: laterRrifFactor } = tenPercentGrowth.yearlyFiguresIn(
      lastPublishedYear + 30,
    );
    expect(laterRrifFactor(65)).toBe(rrifFactor(65));
    expect(laterRrifFactor(80)).toBe(rrifFactor(80));
  });
});
