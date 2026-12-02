import { describe, expect, test } from "vitest";
import { rrifFactors, rrspDollarLimits } from "@/engine/rules/accounts";
import {
  lastPublishedTaxYear,
  ruleBook,
  type RuleBook,
} from "@/engine/rules/ruleBook";

describe("the last published tax year", () => {
  test("is the last year whose figures don't depend on assumed inflation or wage growth", () => {
    const noGrowth = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });
    const tenPercentGrowth = ruleBook({
      inflation: () => 0.1,
      wageGrowth: () => 0.1,
    });
    expect(tenPercentGrowth.yearlyFiguresIn(lastPublishedTaxYear)).toEqual(
      noGrowth.yearlyFiguresIn(lastPublishedTaxYear),
    );
    expect(
      tenPercentGrowth.yearlyFiguresIn(lastPublishedTaxYear + 1),
    ).not.toEqual(noGrowth.yearlyFiguresIn(lastPublishedTaxYear + 1));
  });
});

describe("the RRSP dollar limit", () => {
  const lastPublishedYear = Math.max(...rrspDollarLimits.keys());
  const lastPublishedLimit = rrspDollarLimits.get(lastPublishedYear) ?? 0;
  /** The RRSP dollar limit `years` after its last published year. */
  const limitAfter = (book: RuleBook, years: number) =>
    book.yearlyFiguresIn(lastPublishedYear + years).rrspDollarLimit;

  test.each([...rrspDollarLimits])(
    "is the published one in %i",
    (year, limit) => {
      // Wage growth this high would show a limit grown from the year before.
      const book = ruleBook({ inflation: () => 0, wageGrowth: () => 0.5 });
      expect(book.yearlyFiguresIn(year).rrspDollarLimit).toBe(limit);
    },
  );

  test("grows with wages after its last published year", () => {
    // Published limits are multiples of $10, so doubling leaves nothing to round.
    const book = ruleBook({ inflation: () => 0, wageGrowth: () => 1 });
    expect(limitAfter(book, 1)).toBe(2 * lastPublishedLimit);
    expect(limitAfter(book, 2)).toBe(4 * lastPublishedLimit);
  });

  test("grows with the wage growth of two years before", () => {
    // ITA s.146(1) and s.147.1(1): a year's limit follows average wages in the 12 months to 30 June two years before.
    const book = ruleBook({
      inflation: () => 0,
      wageGrowth: (year) => (year === lastPublishedYear - 1 ? 1 : 0),
    });
    expect(limitAfter(book, 1)).toBe(2 * lastPublishedLimit);
    expect(limitAfter(book, 2)).toBe(2 * lastPublishedLimit);
  });

  // ITA s.147.1(1): https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-147.1.html. Published limits are multiples
  // of $10, so a rise under $5 rounds away and one over $5 rounds up to the next $10.
  test.each([
    [4, 0],
    [6, 10],
  ])(
    "rounds a rise of $%i to $%i, to the nearest ten dollars",
    (rise, roundedRise) => {
      const book = ruleBook({
        inflation: () => 0,
        wageGrowth: () => rise / lastPublishedLimit,
      });
      expect(limitAfter(book, 1)).toBe(lastPublishedLimit + roundedRise);
    },
  );

  // Floating point can put a rise meant to be halfway just under it, so every halfway rise under $100 is tried.
  test.each([5, 15, 25, 35, 45, 55, 65, 75, 85, 95])(
    "rounds a rise of $%i, halfway between two multiples of ten dollars, up",
    (rise) => {
      const book = ruleBook({
        inflation: () => 0,
        wageGrowth: () => rise / lastPublishedLimit,
      });
      expect(limitAfter(book, 1)).toBe(lastPublishedLimit + rise + 5);
    },
  );

  test("grows from the year before's unrounded amount, so rounding never builds up", () => {
    // A rise of $4 a year rounds away in the first year, but not once a second year brings it to $8.
    const book = ruleBook({
      inflation: () => 0,
      wageGrowth: () => 4 / lastPublishedLimit,
    });
    expect(limitAfter(book, 1)).toBe(lastPublishedLimit);
    expect(limitAfter(book, 2)).toBe(lastPublishedLimit + 10);
  });

  test("never falls below the year before's", () => {
    // Wages 10% lower, then 5% higher, are still below where they were. The first estimated limit follows the wage
    // growth of two years before it.
    const book = ruleBook({
      inflation: () => 0,
      wageGrowth: (year) => (year === lastPublishedYear - 1 ? -0.1 : 0.05),
    });
    expect(limitAfter(book, 1)).toBe(lastPublishedLimit);
    expect(limitAfter(book, 2)).toBe(lastPublishedLimit);
  });
});

// Income Tax Regulations s.7308(4), 2026: https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.%2C_c._945/section-7308.html
describe("the RRIF factor", () => {
  const lastPublishedYear = Math.max(...rrifFactors.keys());
  const book = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });
  const { rrifFactor } = book.yearlyFiguresIn(lastPublishedYear);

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
    expect(book.yearlyFiguresIn(lastPublishedYear + 30).rrifFactor).toBe(
      rrifFactor,
    );
  });
});
