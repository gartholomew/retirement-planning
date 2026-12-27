import { describe, expect, test } from "vitest";
import {
  rrifFactors,
  rrspDollarLimits,
  tfsaDollarLimitsFromRule,
} from "@/engine/rules/accounts/publishedYearlyFigures";
import {
  tfsaDollarLimitFromRuleIn,
  tfsaDollarLimits,
} from "@/engine/rules/accounts/tfsaDollarLimits";
import { ruleBook, type RuleBook } from "@/engine/rules";
import {
  lastPublishedTaxYearOf,
  publishedYearlyFigureIn,
} from "@/engine/rules/yearlyFigures";

describe("the RRSP dollar limit", () => {
  const lastPublishedRrspDollarLimitYear =
    lastPublishedTaxYearOf(rrspDollarLimits);
  const lastPublishedRrspDollarLimit = publishedYearlyFigureIn(
    rrspDollarLimits,
    lastPublishedRrspDollarLimitYear,
  );
  const rrspDollarLimitAfter = (
    ruleBookUnderTest: RuleBook,
    yearsAfterLastPublishedYear: number,
  ) =>
    ruleBookUnderTest.yearlyFiguresIn(
      lastPublishedRrspDollarLimitYear + yearsAfterLastPublishedYear,
    ).rrspDollarLimit;

  test.each([...rrspDollarLimits])(
    "is the published one in %i",
    (year, rrspDollarLimit) => {
      // Growth this high would show an RRSP dollar limit grown from the year before.
      const highGrowth = ruleBook({
        inflation: () => 0.5,
        wageGrowth: () => 0.5,
      });
      expect(highGrowth.yearlyFiguresIn(year).rrspDollarLimit).toBe(
        rrspDollarLimit,
      );
    },
  );

  test("grows with wages after its last published year", () => {
    // With no inflation, an RRSP dollar limit that grew with prices would stay where it was. Published RRSP dollar limits
    // are multiples of $10, so doubling leaves nothing to round.
    const wagesDouble = ruleBook({ inflation: () => 0, wageGrowth: () => 1 });
    expect(rrspDollarLimitAfter(wagesDouble, 1)).toBe(
      2 * lastPublishedRrspDollarLimit,
    );
    expect(rrspDollarLimitAfter(wagesDouble, 2)).toBe(
      4 * lastPublishedRrspDollarLimit,
    );
  });

  test("grows with the wage growth of two years before", () => {
    // ITA s.146(1) and s.147.1(1), 2026: a year's RRSP dollar limit follows average wages in the 12 months to 30 June
    // two years before:
    // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
    // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-147.1.html
    const wagesDoubleOnlyTwoYearsBeforeTheFirstEstimate = ruleBook({
      inflation: () => 0,
      wageGrowth: (year) =>
        year === lastPublishedRrspDollarLimitYear - 1 ? 1 : 0,
    });
    expect(
      rrspDollarLimitAfter(wagesDoubleOnlyTwoYearsBeforeTheFirstEstimate, 1),
    ).toBe(2 * lastPublishedRrspDollarLimit);
    expect(
      rrspDollarLimitAfter(wagesDoubleOnlyTwoYearsBeforeTheFirstEstimate, 2),
    ).toBe(2 * lastPublishedRrspDollarLimit);
  });

  // ITA s.147.1(1): https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-147.1.html. Published RRSP dollar limits
  // are multiples of $10, so a rise under $5 rounds away and one over $5 rounds up to the next $10.
  test.each([
    [4, 0],
    [6, 10],
  ])(
    "rounds a rise of $%i to $%i, to the nearest ten dollars",
    (rrspDollarLimitRise, roundedRrspDollarLimitRise) => {
      const growthAddingTheRise = ruleBook({
        inflation: () => 0,
        wageGrowth: () => rrspDollarLimitRise / lastPublishedRrspDollarLimit,
      });
      expect(rrspDollarLimitAfter(growthAddingTheRise, 1)).toBe(
        lastPublishedRrspDollarLimit + roundedRrspDollarLimitRise,
      );
    },
  );

  // Floating point can put a rise meant to be halfway just under it, so every halfway rise under $100 is tried.
  test.each([5, 15, 25, 35, 45, 55, 65, 75, 85, 95])(
    "rounds a rise of $%i, halfway between two multiples of ten dollars, up",
    (rrspDollarLimitRise) => {
      const growthAddingTheRise = ruleBook({
        inflation: () => 0,
        wageGrowth: () => rrspDollarLimitRise / lastPublishedRrspDollarLimit,
      });
      expect(rrspDollarLimitAfter(growthAddingTheRise, 1)).toBe(
        lastPublishedRrspDollarLimit + rrspDollarLimitRise + 5,
      );
    },
  );

  test("grows from the year before's unrounded RRSP dollar limit, so rounding never builds up", () => {
    // A rise of $4 a year rounds away in the first year, but not once a second year brings it to $8.
    const fourDollarsAYear = ruleBook({
      inflation: () => 0,
      wageGrowth: () => 4 / lastPublishedRrspDollarLimit,
    });
    expect(rrspDollarLimitAfter(fourDollarsAYear, 1)).toBe(
      lastPublishedRrspDollarLimit,
    );
    expect(rrspDollarLimitAfter(fourDollarsAYear, 2)).toBe(
      lastPublishedRrspDollarLimit + 10,
    );
  });

  test("never falls below the year before's", () => {
    // Wages 10% lower, then 5% higher, are still below where they were. The first estimated RRSP dollar limit follows
    // the wage growth of two years before it.
    const wagesFallThenRise = ruleBook({
      inflation: () => 0,
      wageGrowth: (year) =>
        year === lastPublishedRrspDollarLimitYear - 1 ? -0.1 : 0.05,
    });
    expect(rrspDollarLimitAfter(wagesFallThenRise, 1)).toBe(
      lastPublishedRrspDollarLimit,
    );
    expect(rrspDollarLimitAfter(wagesFallThenRise, 2)).toBe(
      lastPublishedRrspDollarLimit,
    );
  });
});

// Income Tax Regulations s.7308(4), 2026: https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.%2C_c._945/section-7308.html
describe("the RRIF factor", () => {
  const lastPublishedRrifFactorYear = lastPublishedTaxYearOf(rrifFactors);
  const noGrowth = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });
  const { rrifFactor } = noGrowth.yearlyFiguresIn(lastPublishedRrifFactorYear);

  // s.7308(4): 1 ÷ (90 − age) under 71, so 1 ÷ 25 at 65 and 1 ÷ 20 at 70.
  test.each([
    [65, 0.04],
    [70, 0.05],
  ])("is 1 ÷ (90 − age) at %i, under 71", (age, expectedRrifFactor) => {
    expect(rrifFactor(age)).toBe(expectedRrifFactor);
  });

  test("is from s.7308(4)'s table at 71", () => {
    // The formula would give 1 ÷ 19 at 71, which the table doesn't.
    expect(rrifFactor(71)).not.toBe(1 / (90 - 71));
  });

  test("is 95's at any older age", () => {
    // s.7308(4) gives one RRIF factor for 95 or older.
    expect(rrifFactor(100)).toBe(rrifFactor(95));
  });

  test("stays the last published one after its last published year", () => {
    // Growth this high would show a RRIF factor that grew. One age is under 71 and one is from the table.
    const tenPercentGrowth = ruleBook({
      inflation: () => 0.1,
      wageGrowth: () => 0.1,
    });
    const { rrifFactor: laterRrifFactor } = tenPercentGrowth.yearlyFiguresIn(
      lastPublishedRrifFactorYear + 30,
    );
    expect(laterRrifFactor(65)).toBe(rrifFactor(65));
    expect(laterRrifFactor(80)).toBe(rrifFactor(80));
  });
});

// ITA s.207.01(1) "TFSA dollar limit", 2009 on: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
describe("the TFSA dollar limit", () => {
  const lastPublishedTfsaDollarLimitYear =
    lastPublishedTaxYearOf(tfsaDollarLimits);
  const lastPublishedTfsaDollarLimit = publishedYearlyFigureIn(
    tfsaDollarLimits,
    lastPublishedTfsaDollarLimitYear,
  );
  const tfsaDollarLimitAfter = (
    ruleBookUnderTest: RuleBook,
    yearsAfterLastPublishedYear: number,
  ) =>
    ruleBookUnderTest.tfsaDollarLimitIn(
      lastPublishedTfsaDollarLimitYear + yearsAfterLastPublishedYear,
    );

  test.each([...tfsaDollarLimits])(
    "is the published one in %i",
    (year, tfsaDollarLimit) => {
      // Inflation this high would show a TFSA dollar limit grown by assumed inflation.
      const highInflation = ruleBook({
        inflation: () => 0.5,
        wageGrowth: () => 0,
      });
      expect(highInflation.tfsaDollarLimitIn(year)).toBe(tfsaDollarLimit);
    },
  );

  // The rule book returns a published year's limit as published, so only the rule itself shows what it gives that year.
  test.each([...tfsaDollarLimitsFromRule])(
    "is $5,000 grown by the federal indexation factors since 2009, to the nearest $500, in %i",
    (year, tfsaDollarLimit) => {
      // Not a number, so a year with no stored federal indexation factor fails.
      const unknownInflation = () => NaN;
      expect(tfsaDollarLimitFromRuleIn(year, unknownInflation)).toBe(
        tfsaDollarLimit,
      );
    },
  );

  test("grows with the inflation of the year before, after its last published year", () => {
    // Prices double in the last published year and halve in the next. Wages don't grow, so a TFSA dollar limit that
    // followed them would stay where it was.
    const pricesDoubleThenHalve = ruleBook({
      inflation: (year) =>
        year === lastPublishedTfsaDollarLimitYear ? 1 : -0.5,
      wageGrowth: () => 0,
    });
    expect(tfsaDollarLimitAfter(pricesDoubleThenHalve, 1)).toBeGreaterThan(
      lastPublishedTfsaDollarLimit,
    );
    expect(tfsaDollarLimitAfter(pricesDoubleThenHalve, 2)).toBe(
      lastPublishedTfsaDollarLimit,
    );
  });

  test("grows from its unrounded amount, not from the last published TFSA dollar limit", () => {
    // Prices this much higher turn what rounding added or took away, even a dollar of it, into more than $500.
    const pricesRiseThousandfold = ruleBook({
      inflation: () => 999,
      wageGrowth: () => 0,
    });
    expect(tfsaDollarLimitAfter(pricesRiseThousandfold, 1)).not.toBe(
      1_000 * lastPublishedTfsaDollarLimit,
    );
  });

  test("counts assumed inflation too low to show in a factor rounded to 0.1%", () => {
    // 0.04% a year would round to nothing. Over 500 years it raises prices by 22%.
    const pricesCreepUp = ruleBook({
      inflation: () => 0.0004,
      wageGrowth: () => 0,
    });
    expect(tfsaDollarLimitAfter(pricesCreepUp, 500)).toBeGreaterThan(
      lastPublishedTfsaDollarLimit,
    );
  });
});
