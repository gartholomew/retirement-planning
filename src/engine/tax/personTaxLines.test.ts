import { describe, expect, test } from "vitest";
import { ruleBook, type ShrinkingCreditFigures } from "@/engine/ruleBook";
import { personTaxLines } from "@/engine/tax";

// Every figure for 2026 is published, so no growth assumed for later years reaches it.
const noGrowth = ruleBook({ inflation: () => 0, wageGrowth: () => 0 });
const zeroTaxReturnAmounts = {
  pay: 0,
  interest: 0,
  capitalGains: 0,
  rrspWithdrawals: 0,
  rrifPayments: 0,
  oas: 0,
  rrspContributions: 0,
};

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
        { ...zeroTaxReturnAmounts, interest, capitalGains },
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
        { ...zeroTaxReturnAmounts, pay },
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

  // Recorded from the same calculator on 27 December 2026, its rates "known as of December 9, 2026", with the inputs of
  // the interest cases above but for the birth month. RRIF payments are its "Pension income (eligible for pension tax
  // credit for persons 65+, pension splitting)". Outputs: lines 42000 and 42800, in whole dollars.
  // In 2026 BC's age amount starts shrinking at $44,119 and the federal one at $46,432, as the published figures in
  // taxFigures.test.ts have it. Losing 15 cents a dollar, BC's $5,927 reaches zero at $83,632 and the federal $9,208 at
  // $107,819. The pension income amount is at most $2,000 federally and $1,000 in BC.
  const bornJune1956 = { year: 1956, month: 6 };
  const bornDecember1961 = { year: 1961, month: 12 };
  const bornJanuary1962 = { year: 1962, month: 1 };
  test.each([
    {
      about: "just below where BC's age amount starts shrinking",
      born: bornJune1956,
      interest: 44_000,
      rrifPayments: 0,
      federalTax: 2_568,
      bcTax: 1_358,
    },
    {
      about: "just above where BC's age amount starts shrinking",
      born: bornJune1956,
      interest: 45_000,
      rrifPayments: 0,
      federalTax: 2_708,
      bcTax: 1_455,
    },
    {
      about: "just below where the federal age amount starts shrinking",
      born: bornJune1956,
      interest: 46_000,
      rrifPayments: 0,
      federalTax: 2_848,
      bcTax: 1_520,
    },
    {
      about: "just above where the federal age amount starts shrinking",
      born: bornJune1956,
      interest: 47_000,
      rrifPayments: 0,
      federalTax: 3_000,
      bcTax: 1_584,
    },
    {
      about: "just below where BC's age amount reaches zero",
      born: bornJune1956,
      interest: 83_000,
      rrifPayments: 0,
      federalTax: 10_387,
      bcTax: 4_588,
    },
    {
      about: "just above where BC's age amount reaches zero",
      born: bornJune1956,
      interest: 84_500,
      rrifPayments: 0,
      federalTax: 10_726,
      bcTax: 4_709,
    },
    {
      about: "just below where the federal age amount reaches zero",
      born: bornJune1956,
      interest: 107_000,
      rrifPayments: 0,
      federalTax: 15_811,
      bcTax: 6_617,
    },
    {
      about: "just above where the federal age amount reaches zero",
      born: bornJune1956,
      interest: 108_500,
      rrifPayments: 0,
      federalTax: 16_135,
      bcTax: 6_774,
    },
    {
      about: "for someone who turns 65 in the year's last month",
      born: bornDecember1961,
      interest: 40_000,
      rrifPayments: 0,
      federalTax: 2_008,
      bcTax: 992,
    },
    {
      about: "for someone who turns 65 just after the year ends",
      born: bornJanuary1962,
      interest: 40_000,
      rrifPayments: 0,
      federalTax: 3_297,
      bcTax: 1_324,
    },
    {
      about: "with RRIF payments below both maximum pension income amounts",
      born: bornDecember1961,
      interest: 40_000,
      rrifPayments: 800,
      federalTax: 2_008,
      bcTax: 1_020,
    },
    {
      about: "with RRIF payments between BC's maximum and the federal one",
      born: bornDecember1961,
      interest: 40_000,
      rrifPayments: 1_500,
      federalTax: 2_008,
      bcTax: 1_073,
    },
    {
      about: "with RRIF payments above both maximum pension income amounts",
      born: bornDecember1961,
      interest: 40_000,
      rrifPayments: 3_000,
      federalTax: 2_148,
      bcTax: 1_211,
    },
    {
      about: "with RRIF payments, for someone who turns 65 after the year ends",
      born: bornJanuary1962,
      interest: 40_000,
      rrifPayments: 3_000,
      federalTax: 3_717,
      bcTax: 1_598,
    },
  ])(
    "is within a dollar of TaxTips' federal and BC tax $about",
    ({ born, interest, rrifPayments, federalTax, bcTax }) => {
      const { federal, bc } = personTaxLines(
        born,
        { ...zeroTaxReturnAmounts, interest, rrifPayments },
        2026,
        noGrowth,
      );
      expect(Math.abs(federal.tax - federalTax)).toBeLessThanOrEqual(1);
      expect(Math.abs(bc.tax - bcTax)).toBeLessThanOrEqual(1);
    },
  );

  // Recorded from the same calculator on 31 December 2026, with the inputs of the interest cases above. The first test also
  // changes the birth year, to 1960. RRSP withdrawals are its "RRSP/RRIF withdrawals (when not eligible for pension tax credit)", and RRSP
  // contributions its RRSP deduction. Outputs: lines 23600, 26000, 42000 and 42800, in whole dollars.
  test("gives no pension income amount for the RRSP withdrawals of a person of 66 whose RRSP isn't a RRIF yet", () => {
    const { federal, bc } = personTaxLines(
      { year: 1960, month: 6 },
      { ...zeroTaxReturnAmounts, interest: 41_000, rrspWithdrawals: 3_000 },
      2026,
      noGrowth,
    );
    expect(federal.creditAmounts.pensionIncomeAmount).toBe(0);
    expect(bc.creditAmounts.pensionIncomeAmount).toBe(0);
    // With $3,000 of RRIF payments instead, the pension income amount would take $280 off the federal tax and $56 off
    // the BC tax.
    expect(Math.abs(federal.tax - 2_568)).toBeLessThanOrEqual(1);
    expect(Math.abs(bc.tax - 1_358)).toBeLessThanOrEqual(1);
  });

  test("is on their income less their RRSP contributions", () => {
    const { netIncome, taxableIncome, federal, bc } = personTaxLines(
      bornJune1986,
      { ...zeroTaxReturnAmounts, interest: 55_500, rrspContributions: 10_000 },
      2026,
      noGrowth,
    );
    expect(netIncome).toBe(45_500);
    expect(taxableIncome).toBe(45_500);
    expect(Math.abs(federal.tax - 4_067)).toBeLessThanOrEqual(1);
    expect(Math.abs(bc.tax - 1_808)).toBeLessThanOrEqual(1);
  });

  test("is on $0 when their RRSP contributions are more than their income", () => {
    const { netIncome, taxableIncome, federal, bc } = personTaxLines(
      bornJune1986,
      { ...zeroTaxReturnAmounts, interest: 5_000, rrspContributions: 10_000 },
      2026,
      noGrowth,
    );
    expect(netIncome).toBe(0);
    expect(taxableIncome).toBe(0);
    expect(federal.tax).toBe(0);
    expect(bc.tax).toBe(0);
  });
});

describe("a person's OAS recovery tax", () => {
  // Recorded from the TaxTips.ca Canadian tax calculator on 27 December 2026, its rates "known as of December 9, 2026":
  // https://www.taxtips.ca/calculators/canadian-tax/canadian-tax-calculator.htm
  // Inputs: BC, 2026, single, born in June 1956, no Canada workers benefit, interest as "Other income", and $9,000 of
  // OAS as "Old Age Security (OAS)". Outputs: lines 42200, 26000, 42000 and 42800, in whole dollars.
  // CRA's OAS recovery threshold for 2026 is $95,323: https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
  // At 15 cents a dollar, the tax takes back all $9,000 from a net income of $155,323, before the tax comes off it.
  test.each([
    {
      about: "just below the OAS recovery threshold",
      interest: 86_000,
      oasRecoveryTax: 0,
      taxableIncome: 95_000,
      federalTax: 13_099,
      bcTax: 5_517,
    },
    {
      about: "just above the OAS recovery threshold",
      interest: 87_000,
      oasRecoveryTax: 102,
      taxableIncome: 95_898,
      federalTax: 13_302,
      bcTax: 5_586,
    },
    {
      about: "just below where it takes back all the OAS",
      interest: 146_000,
      oasRecoveryTax: 8_952,
      taxableIncome: 146_048,
      federalTax: 25_428,
      bcTax: 11_397,
    },
    {
      about: "just above where it takes back all the OAS",
      interest: 147_000,
      oasRecoveryTax: 9_000,
      taxableIncome: 147_000,
      federalTax: 25_675,
      bcTax: 11_536,
    },
  ])(
    "is within a dollar of TaxTips' OAS recovery tax, taxable income, and federal and BC tax $about",
    ({ interest, oasRecoveryTax, taxableIncome, federalTax, bcTax }) => {
      const taxLines = personTaxLines(
        { year: 1956, month: 6 },
        { ...zeroTaxReturnAmounts, interest, oas: 9_000 },
        2026,
        noGrowth,
      );
      expect(
        Math.abs(taxLines.oasRecoveryTax - oasRecoveryTax),
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(taxLines.taxableIncome - taxableIncome),
      ).toBeLessThanOrEqual(1);
      expect(Math.abs(taxLines.federal.tax - federalTax)).toBeLessThanOrEqual(
        1,
      );
      expect(Math.abs(taxLines.bc.tax - bcTax)).toBeLessThanOrEqual(1);
    },
  );

  test("is worked out on their income less their RRSP contributions", () => {
    const { oasRecoveryTax } = personTaxLines(
      { year: 1956, month: 6 },
      {
        ...zeroTaxReturnAmounts,
        interest: 97_000,
        oas: 9_000,
        rrspContributions: 10_000,
      },
      2026,
      noGrowth,
    );
    // TaxTips' OAS recovery tax above on $87,000 of interest.
    expect(Math.abs(oasRecoveryTax - 102)).toBeLessThanOrEqual(1);
  });
});

describe("a person's payroll deductions", () => {
  const bornUnder70 = { year: 2000, month: 6 };
  const deductionsFrom = (pay: number, year: number, born = bornUnder70) =>
    personTaxLines(born, { ...zeroTaxReturnAmounts, pay }, year, noGrowth)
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
  // At 65 a person gets the seniors' credit amounts, and still pays CPP contributions.
  const bornToTurn65 = { year: year - 65, month: 6 };
  const risingPrices = ruleBook({
    inflation: () => 0.025,
    wageGrowth: () => 0.03,
  });
  const federalFigures = risingPrices.federalTaxFiguresIn(year);
  const bcFigures = risingPrices.bcTaxFiguresIn(year);
  const cppFigures = risingPrices.cppFiguresIn(year);
  const cppRates = risingPrices.cppContributionRatesIn(year);
  const eiFigures = risingPrices.eiFiguresIn(year);
  const lastNetIncomeWithCreditLeft = ({
    maximum,
    fullUpToNetIncome,
    reductionRate,
  }: ShrinkingCreditFigures) =>
    Math.floor(fullUpToNetIncome + maximum / reductionRate);
  const yearOfOas = 9_000;
  // The incomes where a tax bracket starts, or where a credit or payroll deduction starts or stops changing.
  const thresholds = [
    ...federalFigures.taxBrackets.map(({ threshold }) => threshold),
    ...bcFigures.taxBrackets.map(({ threshold }) => threshold),
    bcFigures.taxReductionCreditFigures.fullUpToNetIncome,
    lastNetIncomeWithCreditLeft(bcFigures.taxReductionCreditFigures),
    federalFigures.ageAmountFigures.fullUpToNetIncome,
    lastNetIncomeWithCreditLeft(federalFigures.ageAmountFigures),
    bcFigures.ageAmountFigures.fullUpToNetIncome,
    lastNetIncomeWithCreditLeft(bcFigures.ageAmountFigures),
    federalFigures.maximumPensionIncomeAmount,
    bcFigures.maximumPensionIncomeAmount,
    cppFigures.basicExemption,
    cppFigures.ympe,
    cppFigures.yampe,
    eiFigures.maximumInsurableEarnings,
    federalFigures.maximumCanadaEmploymentAmount,
    // The interest beside a year of OAS where the OAS recovery tax starts, then where it takes back all the OAS.
    federalFigures.oasRecoveryThreshold - yearOfOas,
    federalFigures.oasRecoveryThreshold -
      yearOfOas +
      yearOfOas / federalFigures.oasRecoveryTaxRate,
  ];
  // Every $5,000 too, up to well past the last of those.
  const amounts = [
    ...Array.from({ length: 200 }, (_, step) => step * 5_000),
    ...thresholds,
  ];
  const taxOn = (taxReturnAmounts: Partial<typeof zeroTaxReturnAmounts>) =>
    personTaxLines(
      bornToTurn65,
      { ...zeroTaxReturnAmounts, ...taxReturnAmounts },
      year,
      risingPrices,
    );

  test.each([
    "pay",
    "interest",
    "rrspWithdrawals",
    "rrifPayments",
    "rrspContributions",
  ])("is never below zero on %s", (kind) => {
    for (const amount of amounts) {
      const { federal, bc } = taxOn({ [kind]: amount });
      expect(federal.tax, String(amount)).toBeGreaterThanOrEqual(0);
      expect(bc.tax, String(amount)).toBeGreaterThanOrEqual(0);
    }
  });

  test("includes an OAS recovery tax from $0 to the OAS received", () => {
    for (const interest of amounts)
      for (const oas of [0, yearOfOas]) {
        const { oasRecoveryTax } = taxOn({ interest, oas });
        expect(oasRecoveryTax, String(interest)).toBeGreaterThanOrEqual(0);
        expect(oasRecoveryTax, String(interest)).toBeLessThanOrEqual(oas);
      }
  });

  test("has every credit and payroll deduction from $0 to its maximum", () => {
    const contributoryEarnings = cppFigures.ympe - cppFigures.basicExemption;
    const maximumBaseCppContribution = cppRates.baseRate * contributoryEarnings;
    const maximumEiPremium =
      eiFigures.eiPremiumRate * eiFigures.maximumInsurableEarnings;
    for (const amount of amounts) {
      const { federal, bc, payrollDeductions } = taxOn({
        pay: amount,
        rrifPayments: amount,
      });
      const creditsAndDeductionsWithMaximums = [
        [
          federal.creditAmounts.basicPersonalAmount,
          federalFigures.basicPersonalAmountFigures.maximum,
        ],
        [
          federal.creditAmounts.canadaEmploymentAmount,
          federalFigures.maximumCanadaEmploymentAmount,
        ],
        [bc.creditAmounts.basicPersonalAmount, bcFigures.basicPersonalAmount],
        [
          federal.creditAmounts.ageAmount,
          federalFigures.ageAmountFigures.maximum,
        ],
        [bc.creditAmounts.ageAmount, bcFigures.ageAmountFigures.maximum],
        [
          federal.creditAmounts.pensionIncomeAmount,
          federalFigures.maximumPensionIncomeAmount,
        ],
        [
          bc.creditAmounts.pensionIncomeAmount,
          bcFigures.maximumPensionIncomeAmount,
        ],
        [bc.taxReductionCredit, bcFigures.taxReductionCreditFigures.maximum],
        [federal.creditAmounts.baseCppContribution, maximumBaseCppContribution],
        [bc.creditAmounts.baseCppContribution, maximumBaseCppContribution],
        [federal.creditAmounts.eiPremium, maximumEiPremium],
        [bc.creditAmounts.eiPremium, maximumEiPremium],
        [
          payrollDeductions.firstAdditionalCppContribution,
          cppRates.firstAdditionalRate * contributoryEarnings,
        ],
        [
          payrollDeductions.secondAdditionalCppContribution,
          cppRates.secondAdditionalRate * (cppFigures.yampe - cppFigures.ympe),
        ],
      ] as const;
      for (const [
        creditOrDeduction,
        maximum,
      ] of creditsAndDeductionsWithMaximums) {
        expect(creditOrDeduction, String(amount)).toBeGreaterThanOrEqual(0);
        expect(creditOrDeduction, String(amount)).toBeLessThanOrEqual(maximum);
      }
    }
  });

  test.each([
    { about: "pay", startingKind: "pay", rising: "pay" },
    { about: "interest", startingKind: "interest", rising: "interest" },
    { about: "OAS", startingKind: "interest", rising: "oas" },
    {
      about: "interest beside OAS",
      startingKind: "interest",
      rising: "interest",
      oas: yearOfOas,
    },
    {
      about: "capital gains",
      startingKind: "interest",
      rising: "capitalGains",
    },
    {
      about: "RRSP withdrawals",
      startingKind: "rrspWithdrawals",
      rising: "rrspWithdrawals",
    },
    {
      about: "RRIF payments",
      startingKind: "rrifPayments",
      rising: "rrifPayments",
    },
  ] as const)(
    "never falls with a dollar more $about",
    ({ startingKind, rising, ...otherIncome }) => {
      for (const amount of amounts) {
        const taxReturnAmounts = {
          ...zeroTaxReturnAmounts,
          ...otherIncome,
          [startingKind]: amount,
        };
        const tax = taxOn(taxReturnAmounts);
        const taxWithADollarMore = taxOn({
          ...taxReturnAmounts,
          [rising]: taxReturnAmounts[rising] + 1,
        });
        expect(
          taxWithADollarMore.federal.tax,
          String(amount),
        ).toBeGreaterThanOrEqual(tax.federal.tax);
        expect(
          taxWithADollarMore.oasRecoveryTax,
          String(amount),
        ).toBeGreaterThanOrEqual(tax.oasRecoveryTax);
        expect(
          taxWithADollarMore.bc.tax,
          String(amount),
        ).toBeGreaterThanOrEqual(tax.bc.tax);
      }
    },
  );
});
