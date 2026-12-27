import { describe, expect, test } from "vitest";
import { ruleBook } from "@/engine/rules";
import { personTaxLines } from "@/engine/tax";

// Every figure for 2026 is published, so no growth assumed for later years reaches it.
const noGrowth = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });
const noIncome = { pay: 0, interest: 0, capitalGains: 0 };

describe("a person's tax", () => {
  const bornJune1986 = { year: 1986, month: 6 };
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
    "is within a dollar of TaxTips' federal and BC tax $about",
    ({ interest, capitalGains, federalTax, bcTax }) => {
      const { federal, bc } = personTaxLines(
        bornJune1986,
        { ...noIncome, interest, capitalGains },
        2026,
        noGrowth,
      );
      expect(Math.abs(federal.tax - federalTax)).toBeLessThanOrEqual(1);
      expect(Math.abs(bc.tax - bcTax)).toBeLessThanOrEqual(1);
    },
  );

  // Recorded from the same calculator on 27 December 2026, its rates "known as of December 9, 2026", with the same
  // inputs, except that the only income is "Employment income", insurable for EI and pensionable for CPP. Outputs: lines
  // 26000, 42000 and 42800, in whole dollars.
  // In 2026 the YMPE is $74,600, the YAMPE $85,000 and the maximum insurable earnings $68,900.
  test.each([
    {
      about: "below the YMPE and the maximum insurable earnings",
      pay: 50_000,
      taxableIncome: 49_535,
      federalTax: 3_985,
      bcTax: 1_859,
    },
    {
      about: "between the YMPE and the YAMPE",
      pay: 80_000,
      taxableIncome: 79_073,
      federalTax: 9_243,
      bcTax: 4_031,
    },
    {
      about: "above the YAMPE and the maximum insurable earnings",
      pay: 120_000,
      taxableIncome: 118_873,
      federalTax: 17_502,
      bcTax: 7_661,
    },
  ])(
    "is within a dollar of TaxTips' taxable income and federal and BC tax with pay $about",
    ({ pay, taxableIncome, federalTax, bcTax }) => {
      const taxLines = personTaxLines(
        bornJune1986,
        { ...noIncome, pay },
        2026,
        noGrowth,
      );
      expect(
        Math.abs(taxLines.taxableIncome - taxableIncome),
      ).toBeLessThanOrEqual(1);
      expect(Math.abs(taxLines.federal.tax - federalTax)).toBeLessThanOrEqual(
        1,
      );
      expect(Math.abs(taxLines.bc.tax - bcTax)).toBeLessThanOrEqual(1);
    },
  );
});

describe("a person's payroll deductions", () => {
  const bornUnder70 = { year: 2000, month: 6 };
  const deductionsFrom = (pay: number, year: number, born = bornUnder70) =>
    personTaxLines(born, { ...noIncome, pay }, year, noGrowth)
      .payrollDeductions;
  const contributionsUpToYmpe = (pay: number, year: number) => {
    const { baseCppContribution, firstAdditionalCppContribution } =
      deductionsFrom(pay, year);
    return baseCppContribution + firstAdditionalCppContribution;
  };
  const secondAdditionalContribution = (pay: number, year: number) =>
    deductionsFrom(pay, year).secondAdditionalCppContribution;
  const eiPremium = (pay: number, year: number) =>
    deductionsFrom(pay, year).eiPremium;

  // CRA publishes one maximum for the base and first additional contributions together:
  // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
  // Second additional contributions: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html
  // EI premiums: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
  test.each([
    {
      about: "base and first additional contributions up to the YMPE",
      year: 2026,
      deductionFrom: contributionsUpToYmpe,
      earningsCeiling: 74_600,
      maximumDeduction: 4_230.45,
    },
    {
      about: "base and first additional contributions up to the YMPE",
      year: 2027,
      deductionFrom: contributionsUpToYmpe,
      earningsCeiling: 76_700,
      maximumDeduction: 4_209,
    },
    {
      about: "second additional contributions up to the YAMPE",
      year: 2026,
      deductionFrom: secondAdditionalContribution,
      earningsCeiling: 85_000,
      maximumDeduction: 416,
    },
    {
      about: "second additional contributions up to the YAMPE",
      year: 2027,
      deductionFrom: secondAdditionalContribution,
      earningsCeiling: 87_400,
      maximumDeduction: 428,
    },
    {
      about: "an EI premium up to the maximum insurable earnings",
      year: 2026,
      deductionFrom: eiPremium,
      earningsCeiling: 68_900,
      maximumDeduction: 1_123.07,
    },
    {
      about: "an EI premium up to the maximum insurable earnings",
      year: 2027,
      deductionFrom: eiPremium,
      earningsCeiling: 70_800,
      maximumDeduction: 1_161.12,
    },
  ])(
    "include $about, where they reach CRA's maximum, in $year",
    ({ year, deductionFrom, earningsCeiling, maximumDeduction }) => {
      expect(deductionFrom(earningsCeiling - 100, year)).toBeLessThan(
        maximumDeduction,
      );
      expect(deductionFrom(earningsCeiling, year)).toBeCloseTo(
        maximumDeduction,
      );
      expect(deductionFrom(300_000, year)).toBeCloseTo(maximumDeduction);
    },
  );

  test("include base and first additional contributions only on pay above the $3,500 basic exemption", () => {
    expect(contributionsUpToYmpe(3_000, 2026)).toBe(0);
    expect(contributionsUpToYmpe(3_500, 2026)).toBe(0);
    // 5.95% of $100
    expect(contributionsUpToYmpe(3_600, 2026)).toBeCloseTo(5.95);
  });

  test("include second additional contributions only on pay above the YMPE", () => {
    // 2026's YMPE
    expect(secondAdditionalContribution(74_600, 2026)).toBe(0);
  });

  // Recorded from the TaxTips.ca calculator on 27 December 2026, with the inputs of the pay cases above but for the
  // birth month. Output: line 30800, in whole dollars.
  test.each([
    { bornIn: "February 1956", born: { year: 1956, month: 2 }, base: 587 },
    { bornIn: "June 1956", born: { year: 1956, month: 6 }, base: 1_760 },
    { bornIn: "December 1956", born: { year: 1956, month: 12 }, base: 3_519 },
    { bornIn: "December 1955", born: { year: 1955, month: 12 }, base: 0 },
  ])(
    "include base contributions until the month a person turns 70, within a dollar of TaxTips' for someone born in $bornIn",
    ({ born, base }) => {
      const { baseCppContribution } = deductionsFrom(100_000, 2026, born);
      expect(Math.abs(baseCppContribution - base)).toBeLessThanOrEqual(1);
    },
  );

  test("include additional contributions until the month a person turns 70", () => {
    const born = { year: 1956, month: 6 };
    const { firstAdditionalCppContribution, secondAdditionalCppContribution } =
      deductionsFrom(100_000, 2026, born);
    // 6 of 12 months of the most for 2026: 1% of $71,100, and CRA's $416.
    // TaxTips gives $2,264 for the two on line 22215, not $563.50. It scales the YMPE to the 6 months but not the YAMPE,
    // which CPP Act s.17.1 scales too: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-17.1.html
    expect(firstAdditionalCppContribution).toBeCloseTo(355.5);
    expect(secondAdditionalCppContribution).toBeCloseTo(208);
  });

  test("include an EI premium at any age", () => {
    const born = { year: 1950, month: 6 };
    // CRA's maximum for 2026
    expect(deductionsFrom(100_000, 2026, born).eiPremium).toBeCloseTo(1_123.07);
  });
});

// 2026's figures are published. 2030 is in BC's indexing freeze. By 2060 both governments' amounts have grown with
// assumed inflation.
describe.each([2026, 2030, 2060])("a person's tax in %i", (year) => {
  // Under 70 in every year tested, so CPP contributions are due on any pay.
  const bornUnder70 = { year: 2000, month: 6 };
  const risingPrices = ruleBook({
    inflation: () => 0.025,
    wageGrowth: () => 0.03,
  });
  const federalFigures = risingPrices.federalTaxFiguresIn(year);
  const bcFigures = risingPrices.bcTaxFiguresIn(year);
  const cppFigures = risingPrices.cppFiguresIn(year);
  const cppRates = risingPrices.cppContributionRatesIn(year);
  const eiFigures = risingPrices.eiFiguresIn(year);
  // The incomes where a tax bracket starts, or where a credit or payroll deduction starts or stops changing.
  const thresholds = [
    ...federalFigures.taxBrackets.map(({ threshold }) => threshold),
    ...bcFigures.taxBrackets.map(({ threshold }) => threshold),
    bcFigures.taxReductionCredit.fullUpToNetIncome,
    Math.floor(
      bcFigures.taxReductionCredit.fullUpToNetIncome +
        bcFigures.taxReductionCredit.maximum /
          bcFigures.taxReductionCredit.reductionRate,
    ),
    cppFigures.basicExemption,
    cppFigures.ympe,
    cppFigures.yampe,
    eiFigures.maximumInsurableEarnings,
    federalFigures.maximumCanadaEmploymentAmount,
  ];
  // Every $5,000 too, up to well past the last of those.
  const amounts = [
    ...Array.from({ length: 200 }, (_, step) => step * 5_000),
    ...thresholds,
  ];
  const taxOn = (income: Partial<typeof noIncome>) =>
    personTaxLines(bornUnder70, { ...noIncome, ...income }, year, risingPrices);

  test.each(["pay", "interest"])("is never below $0 on %s", (kind) => {
    for (const amount of amounts) {
      const { federal, bc } = taxOn({ [kind]: amount });
      expect(federal.tax, String(amount)).toBeGreaterThanOrEqual(0);
      expect(bc.tax, String(amount)).toBeGreaterThanOrEqual(0);
    }
  });

  test("has every credit and payroll deduction from $0 to its maximum", () => {
    const contributoryEarnings = cppFigures.ympe - cppFigures.basicExemption;
    const maximumBaseCppContribution = cppRates.baseRate * contributoryEarnings;
    const maximumEiPremium =
      eiFigures.eiPremiumRate * eiFigures.maximumInsurableEarnings;
    for (const pay of amounts) {
      const { federal, bc, payrollDeductions } = taxOn({ pay });
      const amountsAndMaximums = [
        [
          federal.basicPersonalAmount,
          federalFigures.basicPersonalAmount.maximum,
        ],
        [
          federal.canadaEmploymentAmount,
          federalFigures.maximumCanadaEmploymentAmount,
        ],
        [bc.basicPersonalAmount, bcFigures.basicPersonalAmount],
        [bc.taxReductionCredit, bcFigures.taxReductionCredit.maximum],
        [federal.baseCppContribution, maximumBaseCppContribution],
        [bc.baseCppContribution, maximumBaseCppContribution],
        [federal.eiPremium, maximumEiPremium],
        [bc.eiPremium, maximumEiPremium],
        [
          payrollDeductions.firstAdditionalCppContribution,
          cppRates.firstAdditionalRate * contributoryEarnings,
        ],
        [
          payrollDeductions.secondAdditionalCppContribution,
          cppRates.secondAdditionalRate * (cppFigures.yampe - cppFigures.ympe),
        ],
      ] as const;
      for (const [amount, maximum] of amountsAndMaximums) {
        expect(amount, String(pay)).toBeGreaterThanOrEqual(0);
        expect(amount, String(pay)).toBeLessThanOrEqual(maximum);
      }
    }
  });

  test.each([
    { about: "pay", startingKind: "pay", rising: "pay" },
    { about: "interest", startingKind: "interest", rising: "interest" },
    {
      about: "capital gains",
      startingKind: "interest",
      rising: "capitalGains",
    },
  ] as const)(
    "never falls with a dollar more $about",
    ({ startingKind, rising }) => {
      for (const amount of amounts) {
        const income = { ...noIncome, [startingKind]: amount };
        const tax = taxOn(income);
        const taxWithADollarMore = taxOn({
          ...income,
          [rising]: income[rising] + 1,
        });
        expect(
          taxWithADollarMore.federal.tax,
          String(amount),
        ).toBeGreaterThanOrEqual(tax.federal.tax);
        expect(
          taxWithADollarMore.bc.tax,
          String(amount),
        ).toBeGreaterThanOrEqual(tax.bc.tax);
      }
    },
  );
});
