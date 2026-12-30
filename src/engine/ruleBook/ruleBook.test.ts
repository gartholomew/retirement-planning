import { describe, expect, test, vi } from "vitest";
import {
  lastPublishedTaxYear,
  ruleBook,
  type RuleBook,
} from "@/engine/ruleBook";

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

describe("a year's tax figures", () => {
  test.each(["federalTaxFiguresIn", "bcTaxFiguresIn"] as const)(
    "are worked out from the assumed inflation only the first time %s is asked for them",
    (taxFiguresIn) => {
      const inflation = vi.fn(() => 0.02);
      const twoPercentInflation = ruleBook({ inflation, wageGrowth: () => 0 });
      // After the last published indexation factor, federal or BC, so the figures grow by assumed inflation.
      const year = 2040;
      const taxFigures = twoPercentInflation[taxFiguresIn](year);
      expect(inflation).toHaveBeenCalled();
      inflation.mockClear();
      expect(twoPercentInflation[taxFiguresIn](year)).toEqual(taxFigures);
      expect(inflation).not.toHaveBeenCalled();
    },
  );
});
