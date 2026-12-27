import { describe, expect, test } from "vitest";
import { lastPublishedTaxYear, ruleBook, type RuleBook } from "@/engine/rules";

describe("the last published tax year", () => {
  test("is the last year whose figures don't depend on assumed inflation or wage growth", () => {
    const noGrowth = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });
    const tenPercentGrowth = ruleBook({
      inflation: () => 0.1,
      wageGrowth: () => 0.1,
    });
    const figuresIn = (year: number, book: RuleBook) => ({
      ...book.yearlyFiguresIn(year),
      ...book.cppFiguresIn(year),
      mpea: book.mpeaIn(year),
      cppContributionRates: book.cppContributionRatesIn(year),
      ei: book.eiFiguresIn(year),
      tfsaDollarLimit: book.tfsaDollarLimitIn(year),
      federalTax: book.federalTaxFiguresIn(year),
      bcTax: book.bcTaxFiguresIn(year),
    });
    expect(figuresIn(lastPublishedTaxYear, tenPercentGrowth)).toEqual(
      figuresIn(lastPublishedTaxYear, noGrowth),
    );
    expect(figuresIn(lastPublishedTaxYear + 1, tenPercentGrowth)).not.toEqual(
      figuresIn(lastPublishedTaxYear + 1, noGrowth),
    );
  });
});
