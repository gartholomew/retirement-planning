import { describe, expect, test } from "vitest";
import type { YearMonth } from "@/engine/dates";
import {
  bothRetired,
  bothRetiringIn,
  bothWorking,
  contributionRoomFieldsWith,
  exampleHouseholdProfileWith,
  newScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { partnerKeys } from "@/engine/householdProfile";
import { runScenario } from "@/engine/projection/runScenario";
import { ruleBook } from "@/engine/ruleBook";
import { personTaxLines } from "@/engine/tax";

describe("a person's payroll deductions", () => {
  test("are the CPP contributions and EI premium on their own pay, at their own age, at the year's rates", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      people: {
        partnerA: { born: { year: 1985, month: 3 }, pay: 100_000 },
        // Turned 70 in 2025, so they no longer contribute to CPP. Scenario limits don't allow career pay this late.
        partnerB: { born: { year: 1955, month: 6 }, pay: 50_000 },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050), {
      assumptions: { wageGrowth: 0 },
    });
    const [y2027] = runScenario(householdProfile, scenario).years;
    // Partner A's pay is high enough to reach each of CRA's maximums for 2027: $4,209 of base and first additional CPP
    // contributions, $428 of second additional contributions and a $1,161.12 EI premium. Partner B pays only an EI
    // premium, 1.64% of $50,000.
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
    expect(y2027?.people.partnerA.payrollDeductions).toBeCloseTo(5_798.12);
    expect(y2027?.people.partnerB.payrollDeductions).toBeCloseTo(820);
  });

  test("in the opening year are its months' share of the payroll deductions on pay at its yearly rate", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: { born: { year: 1985, month: 3 }, pay: 64_000 },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026] = runScenario(householdProfile, scenario).years;
    // October to December: 3/12 of the $4,642.95 due on $64,000. That is 5.95% of the pay above the $3,500 basic
    // exemption, and an EI premium of 1.63% of all of it, from the CRA pages above.
    expect(y2026?.people.partnerA.payrollDeductions).toBeCloseTo(1_160.74);
  });
});

describe("a person's taxable income", () => {
  test("in the opening year is its months' share of the whole year's", () => {
    const householdProfile = householdProfileWithOnePay(september2026);
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026] = runScenario(householdProfile, scenario).years;
    // October to December: 3/12 of the whole year's $79,073. toBeCloseTo's -1 allows $5, since TaxTips' figures are in
    // whole dollars.
    expect(y2026?.people.partnerA.taxableIncome).toBeCloseTo(19_768.25, -1);
  });
});

// TaxTips.ca's 2026 federal and BC tax, in whole dollars, as personTaxLines.test.ts records it from its calculator:
// https://www.taxtips.ca/calculators/canadian-tax/canadian-tax-calculator.htm
// A test that sets spending to what an income leaves after TaxTips' tax gets that income and tax back to within a few
// dollars. toBeCloseTo's -1 allows $5.
describe("a person's tax", () => {
  // The projection then opens with all of 2026.
  const december2025 = { year: 2025, month: 12 };
  const noReturnOrInflation = {
    assumptions: { investmentReturn: 0, inflation: 0 },
  };

  test("is on their own RRSP withdrawals, not their partner's", () => {
    const [y2026] = yearsWithTwoRrsps();
    const { partnerA, partnerB } = y2026?.people ?? {};
    expect(partnerA?.rrsp.withdrawals).toBeCloseTo(45_500, -1);
    expect(partnerA?.federalTax).toBeCloseTo(4_067, -1);
    expect(partnerA?.bcTax).toBeCloseTo(1_808, -1);
    expect(partnerB?.rrsp.withdrawals).toBeCloseTo(25_500, -1);
    expect(partnerB?.federalTax).toBeCloseTo(1_267, -1);
    expect(partnerB?.bcTax).toBeCloseTo(0, -1);
  });

  test("is to the cent what the year's withdrawals owe, the part that pays the tax included", () => {
    const [y2026] = yearsWithTwoRrsps();
    for (const partnerKey of partnerKeys) {
      const person = y2026?.people[partnerKey];
      const { federal, bc } = personTaxLines(
        bornJune1986.born,
        {
          pay: 0,
          interest: 0,
          capitalGains: 0,
          rrspWithdrawals: person?.rrsp.withdrawals ?? 0,
          rrifPayments: 0,
          oas: 0,
          rrspContributions: 0,
        },
        2026,
        // Every figure for 2026 is published, so no growth assumed for later years reaches it.
        ruleBook({ inflation: () => 0, wageGrowth: () => 0 }),
      );
      expect(person?.federalTax).toBeCloseTo(federal.tax);
      expect(person?.bcTax).toBeCloseTo(bc.tax);
    }
  });

  test("is lowered by the year's RRSP contributions", () => {
    const householdProfile = householdProfileWithOnePay(december2025);
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050), {
      assumptions: { wageGrowth: 0, inflation: 0 },
    });
    const [y2026] = runScenario(householdProfile, scenario).years;
    const partnerA = y2026?.people.partnerA;
    expect(partnerA?.rrsp.contributions).toBeCloseTo(39_800, -1);
    expect(partnerA?.federalTax).toBeCloseTo(9_243, -1);
    expect(partnerA?.bcTax).toBeCloseTo(4_031, -1);
  });

  test("in the opening year is its months' share of the tax on pay and RRSP contributions at their yearly rates", () => {
    const householdProfile = householdProfileWithOnePay(september2026);
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026] = runScenario(householdProfile, scenario).years;
    const partnerA = y2026?.people.partnerA;
    // October to December: 3/12 of the whole year's $39,800, $9,243 and $4,031.
    expect(partnerA?.rrsp.contributions).toBeCloseTo(9_950, -1);
    expect(partnerA?.federalTax).toBeCloseTo(2_310.75, -1);
    expect(partnerA?.bcTax).toBeCloseTo(1_007.75, -1);
  });

  // personTaxLines.test.ts has the tax on $40,000 of interest with $3,000 of RRIF payments, and on $41,000 of interest
  // with $3,000 of RRSP withdrawals. The same income all from the RRIF, or all from the RRSP, owes the same: $3,000 of
  // RRIF payments already reaches both maximum pension income amounts, and RRSP withdrawals never count for them.
  const withdrawalsFrom65 = [
    {
      kind: "RRIF payments, which count for the pension income amount",
      // Turns 65 in 2026, so their RRSP becomes a RRIF that year.
      born: { year: 1961, month: 12 },
      isRetired: true,
      plannedRetirementYear: null,
      withdrawals: 43_000,
      federalTax: 2_148,
      bcTax: 1_211,
    },
    {
      kind: "RRSP withdrawals, which don't count for the pension income amount",
      // Still working at 66, so their RRSP isn't a RRIF yet.
      born: { year: 1960, month: 6 },
      isRetired: false,
      plannedRetirementYear: 2030,
      withdrawals: 44_000,
      federalTax: 2_568,
      bcTax: 1_358,
    },
  ];

  test.each(withdrawalsFrom65)(
    "from 65 is on $kind",
    ({ withdrawals, federalTax, bcTax, ...person }) => {
      const partnerA = openingYearLivingOn(
        withdrawals - federalTax - bcTax,
        person,
        december2025,
      );
      expect(partnerA?.rrsp.withdrawals).toBeCloseTo(withdrawals, -1);
      expect(partnerA?.federalTax).toBeCloseTo(federalTax, -1);
      expect(partnerA?.bcTax).toBeCloseTo(bcTax, -1);
    },
  );

  test.each(withdrawalsFrom65)(
    "in a short opening year is its months' share of the tax on a whole year of $kind",
    ({ withdrawals, federalTax, bcTax, ...person }) => {
      const partnerA = openingYearLivingOn(
        withdrawals - federalTax - bcTax,
        person,
        september2026,
      );
      // October to December.
      expect(partnerA?.rrsp.withdrawals).toBeCloseTo(withdrawals / 4, -1);
      expect(partnerA?.federalTax).toBeCloseTo(federalTax / 4, -1);
      expect(partnerA?.bcTax).toBeCloseTo(bcTax / 4, -1);
    },
  );

  test("adds to the shortfall left once the RRSP is empty", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: december2025,
        people: { partnerA: { ...bornJune1986, rrsp: { balance: 45_500 } } },
      },
    );
    const scenario = newScenarioWith(householdProfile, noReturnOrInflation, {
      levers: { retirementSpending: 60_000 },
    });
    const [y2026] = runScenario(householdProfile, scenario).years;
    expect(y2026?.people.partnerA.rrsp).toMatchObject({
      withdrawals: 45_500,
      end: 0,
    });
    // $60,000 of spending and TaxTips' $5,875 of tax on $45,500, less the $45,500.
    expect(y2026?.shortfallLeft).toBeCloseTo(20_375, -1);
  });

  test("is $0 on withdrawals from a TFSA", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: december2025,
        people: { partnerA: { tfsa: { balance: 500_000 } } },
      },
    );
    const scenario = newScenarioWith(householdProfile, noReturnOrInflation, {
      levers: { retirementSpending: 100_000 },
    });
    const [y2026] = runScenario(householdProfile, scenario).years;
    expect(y2026?.people.partnerA).toMatchObject({
      tfsa: { withdrawals: 100_000 },
      federalTax: 0,
      bcTax: 0,
    });
  });

  /**
   * A couple under 65 who live on two RRSPs. In proportion to the balances, 2026 withdraws $45,500 and $25,500. TaxTips
   * has $5,875 and $1,267 of tax on those, which leaves the $63,858 they spend.
   */
  function yearsWithTwoRrsps() {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: december2025,
        people: {
          partnerA: { ...bornJune1986, rrsp: { balance: 455_000 } },
          partnerB: { ...bornJune1986, rrsp: { balance: 255_000 } },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, noReturnOrInflation, {
      levers: { retirementSpending: 63_858 },
    });
    return runScenario(householdProfile, scenario).years;
  }

  /** Partner A's opening year, in a household that lives on nothing but partner A's RRSP or RRIF. */
  function openingYearLivingOn(
    yearlySpending: number,
    {
      born,
      isRetired,
      plannedRetirementYear,
    }: {
      born: YearMonth;
      isRetired: boolean;
      plannedRetirementYear: number | null;
    },
    balanceDate: YearMonth,
  ) {
    const householdProfile = exampleHouseholdProfileWith(noInvestments, {
      balanceDate,
      spendingWhileWorking: yearlySpending,
      people: {
        partnerA: { born, isRetired, pay: 0, rrsp: { balance: 500_000 } },
        partnerB: { isRetired: true },
      },
    });
    const scenario = newScenarioWith(householdProfile, noReturnOrInflation, {
      levers: {
        retirementSpending: yearlySpending,
        people: { partnerA: { plannedRetirementYear } },
      },
    });
    return runScenario(householdProfile, scenario).years[0]?.people.partnerA;
  }
});

/**
 * One person paid $120,000, whose RRSP takes the whole surplus of $39,800. TaxTips has $118,873 of taxable income on
 * that pay, so $79,073 is left, the taxable income it has on pay of $80,000. The credit amounts match too: both pays
 * are above the YMPE and the maximum insurable earnings. So the tax is TaxTips' on $80,000: $9,243 and $4,031.
 */
const householdProfileWithOnePay = (balanceDate: YearMonth) =>
  exampleHouseholdProfileWith(bothWorking, noInvestments, {
    balanceDate,
    // $120,000 less $39,800, that tax, and CRA's maximums for 2026: $4,230.45 and $416 of CPP contributions and a
    // $1,123.07 EI premium, from the CRA pages above.
    spendingWhileWorking: 61_156.48,
    people: {
      partnerA: {
        ...bornJune1986,
        pay: 120_000,
        rrsp: contributionRoomFieldsWith(50_000),
      },
      partnerB: { pay: 0 },
    },
  });

const bornJune1986 = { born: { year: 1986, month: 6 } };
const september2026 = { year: 2026, month: 9 };
