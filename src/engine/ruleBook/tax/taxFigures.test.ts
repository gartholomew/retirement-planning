import { describe, expect, test } from "vitest";
import { ruleBook } from "@/engine/ruleBook";

// Not a number, so an amount that grew by assumed inflation instead of an official indexation factor fails.
const unknownInflation = ruleBook({
  inflation: () => NaN,
  wageGrowth: () => 0,
});

describe("the federal tax figures", () => {
  // CRA's table of indexed amounts, 2026 and 2027: https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
  test.each([
    {
      year: 2026,
      taxBracketThresholds: [0, 58_523, 117_045, 181_440, 258_482],
      basicPersonalAmountFigures: { maximum: 16_452, minimum: 14_829 },
      ageAmountFigures: { maximum: 9_208, fullUpToNetIncome: 46_432 },
      maximumCanadaEmploymentAmount: 1_501,
    },
    {
      year: 2027,
      taxBracketThresholds: [0, 60_044, 120_088, 186_157, 265_203],
      basicPersonalAmountFigures: { maximum: 16_879, minimum: 15_214 },
      ageAmountFigures: { maximum: 9_448, fullUpToNetIncome: 47_639 },
      maximumCanadaEmploymentAmount: 1_540,
    },
  ])(
    "are the law's amounts grown by each federal indexation factor, to the nearest dollar, in $year",
    ({
      year,
      taxBracketThresholds,
      basicPersonalAmountFigures,
      ageAmountFigures,
      maximumCanadaEmploymentAmount,
    }) => {
      const figures = unknownInflation.federalTaxFiguresIn(year);
      expect(figures.taxBrackets.map(({ threshold }) => threshold)).toEqual(
        taxBracketThresholds,
      );
      expect(figures.basicPersonalAmountFigures).toMatchObject(
        basicPersonalAmountFigures,
      );
      expect(figures.ageAmountFigures).toMatchObject(ageAmountFigures);
      expect(figures.maximumCanadaEmploymentAmount).toBe(
        maximumCanadaEmploymentAmount,
      );
    },
  );

  test("include CRA's OAS recovery threshold for 2027, grown from its one for 2026 by the federal indexation factor", () => {
    // CRA's table of indexed amounts, 2026 and 2027: https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
    expect(
      unknownInflation.federalTaxFiguresIn(2027).oasRecoveryThreshold,
    ).toBe(97_801);
  });

  test("grow with the inflation of the year before, after the last published federal indexation factor", () => {
    // Prices double in 2027 and halve in 2028. The last published federal indexation factor is 2027's.
    const pricesDoubleThenHalve = ruleBook({
      inflation: (year) => (year === 2027 ? 1 : -0.5),
      wageGrowth: () => 0,
    });
    const topBracketThresholdIn = (year: number) =>
      pricesDoubleThenHalve.federalTaxFiguresIn(year).taxBrackets.at(-1)
        ?.threshold;
    // CRA's 2027 threshold is $265,203.
    expect(topBracketThresholdIn(2028)).toBe(530_406);
    expect(topBracketThresholdIn(2029)).toBe(265_203);
  });
});

describe("the BC tax figures", () => {
  test("are the law's amounts grown by each BC indexation factor, to the nearest dollar, in 2026", () => {
    const figures = unknownInflation.bcTaxFiguresIn(2026);
    // BC's tax rates page, 2026: https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/tax-rates
    expect(figures.taxBrackets.map(({ threshold }) => threshold)).toEqual([
      0, 50_363, 100_728, 115_648, 140_430, 190_405, 265_545,
    ]);
    // BC's basic tax credits page, 2026: https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/basic
    expect(figures.basicPersonalAmount).toBe(13_216);
    expect(figures.ageAmountFigures).toMatchObject({
      maximum: 5_927,
      fullUpToNetIncome: 44_119,
    });
    expect(figures.taxReductionCreditFigures).toMatchObject({
      // A change in the law set the $690 for 2026, so no indexation factor raises it to that year.
      maximum: 690,
      fullUpToNetIncome: 25_570,
    });
  });

  // BC Income Tax Act s.4.52(4.25): https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.52
  test.each([2027, 2028, 2029, 2030])(
    "stay at their 2026 values in %i, whatever inflation is",
    (year) => {
      expect(unknownInflation.bcTaxFiguresIn(year)).toEqual(
        unknownInflation.bcTaxFiguresIn(2026),
      );
    },
  );

  test("grow again from their 2026 values in 2031, with the inflation of 2030 and none of the years before", () => {
    // Prices double every year to 2029 and in 2030 rise by half.
    const highInflation = ruleBook({
      inflation: (year) => (year === 2030 ? 0.5 : 1),
      wageGrowth: () => 0,
    });
    const { taxReductionCreditFigures } = highInflation.bcTaxFiguresIn(2031);
    // Half as much again as 2026's $690.
    expect(taxReductionCreditFigures.maximum).toBe(1_035);
  });
});

describe("the maximum pension income amount", () => {
  // The $2,000 is ITA s.118(3)'s, 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
  // The $1,000 is BC Income Tax Act s.4.32's, 2026: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.32
  // ITA s.117.1(2) and BC Income Tax Act s.4.52(1) list the amounts each government indexes, and neither lists this one:
  // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
  // https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.52
  test("never grows with prices, federal or BC", () => {
    const pricesDouble = ruleBook({ inflation: () => 1, wageGrowth: () => 0 });
    expect(
      pricesDouble.federalTaxFiguresIn(2060).maximumPensionIncomeAmount,
    ).toBe(2_000);
    expect(pricesDouble.bcTaxFiguresIn(2060).maximumPensionIncomeAmount).toBe(
      1_000,
    );
  });
});
