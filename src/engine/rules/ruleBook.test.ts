import { describe, expect, test } from "vitest";
import { lastPublishedTaxYear, ruleBook } from "@/engine/rules/ruleBook";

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
