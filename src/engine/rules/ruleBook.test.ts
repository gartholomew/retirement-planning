import { describe, expect, test } from "vitest";
import { lastPublishedTaxYear, ruleBook, type RuleBook } from "@/engine/rules";

describe("the last published tax year", () => {
  test("is the last year whose figures don't depend on assumed inflation or wage growth", () => {
    const noGrowth = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });
    const tenPercentGrowth = ruleBook({
      inflation: () => 0.1,
      wageGrowth: () => 0.1,
    });
    // Calls every method of the rule book, so a new kind of yearly figure is checked too. Without the spread, TypeScript
    // gives each method the type `any`.
    const figuresIn = (year: number, book: RuleBook) =>
      Object.fromEntries(
        Object.entries({ ...book }).map(([methodName, figureIn]) => [
          methodName,
          figureIn(year),
        ]),
      );
    expect(figuresIn(lastPublishedTaxYear, tenPercentGrowth)).toEqual(
      figuresIn(lastPublishedTaxYear, noGrowth),
    );
    expect(figuresIn(lastPublishedTaxYear + 1, tenPercentGrowth)).not.toEqual(
      figuresIn(lastPublishedTaxYear + 1, noGrowth),
    );
  });
});
