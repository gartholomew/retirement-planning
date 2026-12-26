import { describe, expect, test } from "vitest";
import { ruleBook } from "@/engine/rules";
import { personTaxLines } from "@/engine/tax";

// Every figure for 2026 is published, so no growth assumed for later years reaches it.
const noGrowth = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });
const taxIn2026 = (income: { interest: number; capitalGains: number }) =>
  personTaxLines(income, 2026, noGrowth);

describe("a person's tax", () => {
  // Recorded from the TaxTips.ca Canadian tax calculator on 26 December 2026, its rates "known as of December 9, 2026":
  // https://www.taxtips.ca/calculators/canadian-tax/canadian-tax-calculator.htm
  // Inputs: BC, 2026, single, born in June 1986, no Canada workers benefit, interest as "Other income", and the whole
  // gain as "Capital gains in excess of capital losses". Outputs: lines 42000 and 42800, in whole dollars.
  // In 2026 the BC tax reduction credit starts shrinking at $25,570 and ends at $44,952, and the federal basic personal
  // amount falls from $181,440 to $258,482, as the published figures in taxFigures.test.ts have it.
  test.each([
    {
      about: "with income under the basic personal amounts",
      interest: 10_000,
      capitalGains: 0,
      federalTax: 0,
      bcTax: 0,
    },
    {
      about: "just below where the BC tax reduction credit starts shrinking",
      interest: 25_500,
      capitalGains: 0,
      federalTax: 1_267,
      bcTax: 0,
    },
    {
      about: "just above where the BC tax reduction credit starts shrinking",
      interest: 26_000,
      capitalGains: 0,
      federalTax: 1_337,
      bcTax: 41,
    },
    {
      about: "just below where the BC tax reduction credit ends",
      interest: 44_500,
      capitalGains: 0,
      federalTax: 3_927,
      bcTax: 1_736,
    },
    {
      about: "just above where the BC tax reduction credit ends",
      interest: 45_500,
      capitalGains: 0,
      federalTax: 4_067,
      bcTax: 1_808,
    },
    {
      about: "with interest and a capital gain",
      interest: 60_000,
      capitalGains: 100_000,
      federalTax: 16_443,
      bcTax: 6_932,
    },
    {
      about: "just below where the federal basic personal amount falls",
      interest: 181_000,
      capitalGains: 0,
      federalTax: 34_515,
      bcTax: 16_534,
    },
    {
      about: "where the federal basic personal amount is halfway down",
      interest: 220_000,
      capitalGains: 0,
      federalTax: 45_926,
      bcTax: 22_889,
    },
    {
      about: "above where the federal basic personal amount stops falling",
      interest: 300_000,
      capitalGains: 0,
      federalTax: 70_900,
      bcTax: 37_604,
    },
  ])(
    "is within $1 of TaxTips' federal and BC tax $about",
    ({ interest, capitalGains, federalTax, bcTax }) => {
      const { federal, bc } = taxIn2026({ interest, capitalGains });
      expect(Math.abs(federal.tax - federalTax)).toBeLessThanOrEqual(1);
      expect(Math.abs(bc.tax - bcTax)).toBeLessThanOrEqual(1);
    },
  );
});

// 2026's figures are published. 2030 is in BC's indexing freeze. By 2060 both governments' amounts have grown with
// assumed inflation.
describe.each([2026, 2030, 2060])("a person's tax in %i", (year) => {
  const risingPrices = ruleBook({
    inflation: () => 0.025,
    wageGrowth: () => 0.03,
  });
  const federalFigures = risingPrices.federalTaxFiguresIn(year);
  const bcFigures = risingPrices.bcTaxFiguresIn(year);
  // The incomes where a tax bracket starts, or where a credit starts or stops shrinking.
  const thresholds = [
    ...federalFigures.taxBrackets.map(({ threshold }) => threshold),
    ...bcFigures.taxBrackets.map(({ threshold }) => threshold),
    bcFigures.taxReductionCredit.fullUpToNetIncome,
    Math.floor(
      bcFigures.taxReductionCredit.fullUpToNetIncome +
        bcFigures.taxReductionCredit.maximum /
          bcFigures.taxReductionCredit.reductionRate,
    ),
  ];
  // Every $5,000 too, up to well past the last of those.
  const incomes = [
    ...Array.from({ length: 200 }, (_, step) => step * 5_000),
    ...thresholds,
  ];
  const taxOn = (interest: number, capitalGains = 0) =>
    personTaxLines({ interest, capitalGains }, year, risingPrices);

  test("is never below $0, federal or BC", () => {
    for (const income of incomes) {
      const { federal, bc } = taxOn(income);
      expect(federal.tax, String(income)).toBeGreaterThanOrEqual(0);
      expect(bc.tax, String(income)).toBeGreaterThanOrEqual(0);
    }
  });

  test("has every credit from $0 to its maximum", () => {
    for (const income of incomes) {
      const { federal, bc } = taxOn(income);
      const creditsAndMaximums = [
        [
          federal.basicPersonalAmount,
          federalFigures.basicPersonalAmount.maximum,
        ],
        [bc.basicPersonalAmount, bcFigures.basicPersonalAmount],
        [bc.taxReductionCredit, bcFigures.taxReductionCredit.maximum],
      ] as const;
      for (const [credit, maximum] of creditsAndMaximums) {
        expect(credit, String(income)).toBeGreaterThanOrEqual(0);
        expect(credit, String(income)).toBeLessThanOrEqual(maximum);
      }
    }
  });

  test.each([
    { kind: "interest", moreInterest: 1, moreCapitalGains: 0 },
    { kind: "capital gains", moreInterest: 0, moreCapitalGains: 1 },
  ])(
    "never falls with a dollar more $kind",
    ({ moreInterest, moreCapitalGains }) => {
      for (const income of incomes) {
        const tax = taxOn(income);
        const taxWithADollarMore = taxOn(
          income + moreInterest,
          moreCapitalGains,
        );
        expect(
          taxWithADollarMore.federal.tax,
          String(income),
        ).toBeGreaterThanOrEqual(tax.federal.tax);
        expect(
          taxWithADollarMore.bc.tax,
          String(income),
        ).toBeGreaterThanOrEqual(tax.bc.tax);
      }
    },
  );
});
