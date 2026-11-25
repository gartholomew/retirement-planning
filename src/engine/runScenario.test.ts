import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/runScenario";

describe("a plain projection", () => {
  test("runs yearly from the balance date's year to the year of the last death", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: {
        first: { born: { year: 1985, month: 3 } },
        second: { born: { year: 1987, month: 8 } },
      },
    });
    const scenario = exampleScenarioWith({
      assumptions: { deathAges: { first: 95, second: 92 } },
    });
    const { years } = runScenario(profile, scenario);
    // The first dies at the end of 2080, the second at the end of 2079: 2026 to 2080 is 55 years.
    expect(years).toHaveLength(55);
    expect(years[0]).toMatchObject({ year: 2026 });
    expect(years.at(-1)).toMatchObject({ year: 2080 });
  });

  test("starts with the next year when the balance date is in December", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
    });
    const { years } = runScenario(profile, exampleScenarioWith({}));
    expect(years[0]).toMatchObject({ year: 2027 });
  });
});

describe("a projection year's price index", () => {
  const scenario = exampleScenarioWith({ assumptions: { inflation: 0.05 } });

  test("is 1 in the balance date's year and grows with inflation", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
    });
    const [y2026, , y2028] = runScenario(profile, scenario).years;
    expect(y2026).toMatchObject({ year: 2026, priceIndex: 1 });
    // 1.05 × 1.05
    expect(y2028?.year).toBe(2028);
    expect(y2028?.priceIndex).toBeCloseTo(1.1025, 10);
  });

  test("counts from the balance date's year when the projection starts the next year", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    expect(y2027).toMatchObject({ year: 2027, priceIndex: 1.05 });
  });
});

describe("a person's pay", () => {
  test("grows with wage growth until their retirement date, the first year without it", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: { first: { retired: false, pay: 72_000 } },
    });
    const scenario = exampleScenarioWith({
      people: { first: { plannedRetirementYear: 2028 } },
      assumptions: { wageGrowth: 0.05 },
    });
    const [y2027, y2028] = runScenario(profile, scenario).years;
    // 1.05 × $72,000
    expect(y2027?.people.first.pay).toBeCloseTo(75_600);
    expect(y2028?.people.first.pay).toBe(0);
  });

  test("is scaled to the opening year's months", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: { first: { retired: false, pay: 72_000 } },
    });
    const scenario = exampleScenarioWith({
      people: { first: { plannedRetirementYear: 2050 } },
    });
    const [y2026] = runScenario(profile, scenario).years;
    // October to December: 3/12 × $72,000
    expect(y2026?.people.first.pay).toBe(18_000);
  });

  test("is none for someone already retired, whose household profile's pay is part-time pay", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: true, pay: 20_000 } },
    });
    const scenario = exampleScenarioWith({
      people: { first: { plannedRetirementYear: null } },
    });
    const [openingYear] = runScenario(profile, scenario).years;
    expect(openingYear?.people.first.pay).toBe(0);
  });
});

describe("the household's spending", () => {
  const spendingWhileWorking = 50_000;
  const retirementSpending = 40_000;

  test("is spending while working until the first retirement date, then retirement spending", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking,
      people: { first: { retired: false }, second: { retired: false } },
    });
    const scenario = exampleScenarioWith({
      retirementSpending,
      people: {
        first: { plannedRetirementYear: 2031 },
        second: { plannedRetirementYear: 2029 },
      },
      assumptions: { inflation: 0 },
    });
    const [, y2028, y2029] = runScenario(profile, scenario).years;
    expect(y2028).toMatchObject({ year: 2028, spending: 50_000 });
    expect(y2029).toMatchObject({ year: 2029, spending: 40_000 });
  });

  test("is retirement spending from the start when someone is already retired", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking,
      people: { first: { retired: true }, second: { retired: false } },
    });
    const scenario = exampleScenarioWith({
      retirementSpending,
      people: { first: { plannedRetirementYear: null } },
      assumptions: { inflation: 0 },
    });
    const [openingYear] = runScenario(profile, scenario).years;
    // Their retirement date is past, so the first retirement date is too.
    expect(openingYear?.spending).toBe(40_000);
  });

  test("stays flat in today's dollars", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking,
      people: { first: { retired: false }, second: { retired: false } },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: 2050 },
        second: { plannedRetirementYear: 2050 },
      },
      assumptions: { inflation: 0.05 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    // 1.05 × $50,000
    expect(y2027?.spending).toBeCloseTo(52_500);
  });

  test("is scaled to the opening year's months", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      spendingWhileWorking,
      people: { first: { retired: false }, second: { retired: false } },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: 2050 },
        second: { plannedRetirementYear: 2050 },
      },
    });
    const [y2026] = runScenario(profile, scenario).years;
    // October to December: 3/12 × $50,000
    expect(y2026?.spending).toBe(12_500);
  });
});

describe("an account", () => {
  test("earns the investment return, compounded over the opening year's months", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 6 },
      // A surplus every year, so nothing is drawn.
      spendingWhileWorking: 50_000,
      people: {
        first: { retired: false, pay: 72_000, rrsp: { balance: 100_000 } },
        second: { retired: false, pay: 64_000 },
      },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: 2050 },
        second: { plannedRetirementYear: 2050 },
      },
      assumptions: { investmentReturn: 0.1025, inflation: 0 },
    });
    const [y2026, y2027] = runScenario(profile, scenario).years;
    // July to December, half a year: 1.1025^0.5 = 1.05.
    expect(y2026?.people.first.rrsp.start).toBe(100_000);
    expect(y2026?.people.first.rrsp.return).toBeCloseTo(5_000);
    expect(y2026?.people.first.rrsp.end).toBeCloseTo(105_000);
    // 10.25% of $105,000
    expect(y2027?.people.first.rrsp.start).toBeCloseTo(105_000);
    expect(y2027?.people.first.rrsp.return).toBeCloseTo(10_762.5);
  });

  test("earns half the year's return on the year's contributions, which land mid-year", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking: 0,
      people: {
        first: {
          retired: false,
          pay: 20_000,
          nonRegistered: { balance: 100_000 },
        },
        second: { retired: false, pay: 0 },
      },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: 2050 },
        second: { plannedRetirementYear: 2050 },
      },
      assumptions: { investmentReturn: 0.1025, inflation: 0, wageGrowth: 0 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    const nonRegistered = y2027?.people.first.nonRegistered;
    expect(nonRegistered?.contributions).toBe(20_000);
    // 10.25% of $100,000, and half a year's 5% of $20,000.
    expect(nonRegistered?.return).toBeCloseTo(11_250);
    expect(nonRegistered?.end).toBeCloseTo(131_250);
  });

  test("earns the return for half the opening year's months on its contributions", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 6 },
      spendingWhileWorking: 0,
      people: {
        first: {
          retired: false,
          pay: 40_000,
          nonRegistered: { balance: 100_000 },
        },
        second: { retired: false, pay: 0 },
      },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: 2050 },
        second: { plannedRetirementYear: 2050 },
      },
      assumptions: { investmentReturn: 0.1025 },
    });
    const [y2026] = runScenario(profile, scenario).years;
    const nonRegistered = y2026?.people.first.nonRegistered;
    // July to December: 6/12 × $40,000
    expect(nonRegistered?.contributions).toBe(20_000);
    // 5% of $100,000 over the six months, and 1.1025^0.25 − 1 = √1.05 − 1 ≈ 2.4695% of $20,000 over three.
    expect(nonRegistered?.return).toBeCloseTo(5_493.9, 1);
  });

  test("forgoes half the year's return on the year's withdrawals, which can take what it holds by mid-year", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          ...noInvestments,
          nonRegistered: { balance: 100_000 },
        },
        second: { retired: true, ...noInvestments },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 104_000,
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: null },
      },
      assumptions: { investmentReturn: 0.1025, inflation: 0 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    const nonRegistered = y2027?.people.first.nonRegistered;
    // $104,000 is within the $105,000 the account holds mid-year.
    expect(nonRegistered?.withdrawals).toBe(104_000);
    // 10.25% of $100,000, less half a year's 5% of $104,000.
    expect(nonRegistered?.return).toBeCloseTo(5_050);
    expect(nonRegistered?.end).toBeCloseTo(1_050);
  });
});

describe("a surplus", () => {
  test("goes to non-registered, split by each person's pay", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking: 50_000,
      people: {
        first: { retired: false, pay: 60_000, nonRegistered: { balance: 0 } },
        second: { retired: false, pay: 40_000, nonRegistered: { balance: 0 } },
      },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: 2050 },
        second: { plannedRetirementYear: 2050 },
      },
      assumptions: { investmentReturn: 0, inflation: 0, wageGrowth: 0 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    // $100,000 of pay less $50,000 of spending, split 60:40.
    expect(y2027?.people.first).toMatchObject({
      rrsp: { contributions: 0 },
      tfsa: { contributions: 0 },
      nonRegistered: { contributions: 30_000, end: 30_000 },
    });
    expect(y2027?.people.second).toMatchObject({
      rrsp: { contributions: 0 },
      tfsa: { contributions: 0 },
      nonRegistered: { contributions: 20_000, end: 20_000 },
    });
  });
});

describe("a shortfall", () => {
  test("draws non-registered, then RRSP, then TFSA, each from both partners in proportion to their balances", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          nonRegistered: { balance: 30_000 },
          rrsp: { balance: 10_000 },
          tfsa: { balance: 50_000 },
        },
        second: {
          retired: true,
          nonRegistered: { balance: 10_000 },
          rrsp: { balance: 30_000 },
          tfsa: { balance: 50_000 },
        },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 60_000,
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: null },
      },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    // All $40,000 of non-registered, then $20,000 of the $40,000 in RRSPs, split 10:30.
    expect(y2027?.people.first).toMatchObject({
      nonRegistered: { withdrawals: 30_000, end: 0 },
      rrsp: { withdrawals: 5_000, end: 5_000 },
      tfsa: { withdrawals: 0 },
    });
    expect(y2027?.people.second).toMatchObject({
      nonRegistered: { withdrawals: 10_000, end: 0 },
      rrsp: { withdrawals: 15_000, end: 15_000 },
      tfsa: { withdrawals: 0 },
    });
  });
});

describe("the year the money runs out", () => {
  test("is the first year a shortfall is more than the investments hold", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 100_000 },
        },
        second: {
          retired: true,
          born: { year: 1987, month: 8 },
          ...noInvestments,
        },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 60_000,
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: null },
      },
      // Both die at the end of 2029.
      assumptions: {
        investmentReturn: 0,
        inflation: 0,
        deathAges: { first: 44, second: 42 },
      },
    });
    const { years, yearMoneyRunsOut } = runScenario(profile, scenario);
    // $60,000 in 2027 leaves $40,000 for 2028's $60,000.
    expect(yearMoneyRunsOut).toBe(2028);
    expect(years[1]?.people.first.nonRegistered).toMatchObject({
      withdrawals: 40_000,
      end: 0,
    });
  });

  test("is null when the investments reach $0 only at the last death", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 120_000 },
        },
        second: {
          retired: true,
          born: { year: 1987, month: 8 },
          ...noInvestments,
        },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 60_000,
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: null },
      },
      // Both die at the end of 2028.
      assumptions: {
        investmentReturn: 0,
        inflation: 0,
        deathAges: { first: 43, second: 41 },
      },
    });
    // $60,000 in each of 2027 and 2028.
    expect(runScenario(profile, scenario).yearMoneyRunsOut).toBeNull();
  });
});

describe("the lowest point", () => {
  test("is the smallest the investments are at a year's end, in today's dollars", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 174_825 },
        },
        second: {
          retired: true,
          born: { year: 1987, month: 8 },
          ...noInvestments,
        },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 30_000,
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: null },
      },
      // Both die at the end of 2028.
      assumptions: {
        investmentReturn: 0,
        inflation: 0.05,
        deathAges: { first: 43, second: 41 },
      },
    });
    // Spending is 1.05 × $30,000 = $31,500 in 2027 and 1.05² × $30,000 = $33,075 in 2028, leaving $110,250: $100,000
    // in today's dollars.
    const { lowestPoint } = runScenario(profile, scenario);
    expect(lowestPoint?.year).toBe(2028);
    expect(lowestPoint?.amount).toBeCloseTo(100_000);
  });

  test("leaves out the years before the first retirement date", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking: 60_000,
      people: {
        first: {
          retired: false,
          pay: 0,
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 400_000 },
        },
        second: {
          retired: false,
          pay: 0,
          born: { year: 1987, month: 8 },
          ...noInvestments,
        },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 30_000,
      people: {
        first: { plannedRetirementYear: 2028 },
        second: { plannedRetirementYear: 2028 },
      },
      // Both die at the end of 2028.
      assumptions: {
        investmentReturn: 0.1025,
        inflation: 0,
        deathAges: { first: 43, second: 41 },
      },
    });
    // 2027 ends at $378,000: $400,000 earning 10.25%, less $60,000 that forgoes half a year's 5%. 2028 ends at
    // $385,245: $378,000 earning 10.25%, less $30,000 that forgoes half a year's 5%.
    const { lowestPoint } = runScenario(profile, scenario);
    expect(lowestPoint?.year).toBe(2028);
    expect(lowestPoint?.amount).toBeCloseTo(385_245);
  });

  test("is $0 in the year the money runs out", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 100_000 },
        },
        second: {
          retired: true,
          born: { year: 1987, month: 8 },
          ...noInvestments,
        },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 60_000,
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: null },
      },
      // Both die at the end of 2029.
      assumptions: {
        investmentReturn: 0,
        inflation: 0,
        deathAges: { first: 44, second: 42 },
      },
    });
    // $60,000 in 2027 leaves $40,000 for 2028's $60,000.
    expect(runScenario(profile, scenario).lowestPoint).toEqual({
      amount: 0,
      year: 2028,
    });
  });

  test("is null when the last death comes before the first retirement date", () => {
    const profile = exampleProfileWith({
      people: {
        first: { retired: false, born: { year: 1985, month: 3 } },
        second: { retired: false, born: { year: 1987, month: 8 } },
      },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: 2040 },
        second: { plannedRetirementYear: 2040 },
      },
      // Both die at the end of 2030.
      assumptions: { deathAges: { first: 45, second: 43 } },
    });
    expect(runScenario(profile, scenario).lowestPoint).toBeNull();
  });
});

describe("what's left", () => {
  test("is the investments at the last death, in today's dollars, with their RRSP part", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 174_825 },
        },
        second: {
          retired: true,
          born: { year: 1987, month: 8 },
          ...noInvestments,
          rrsp: { balance: 22_050 },
        },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 30_000,
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: null },
      },
      // Both die at the end of 2028.
      assumptions: {
        investmentReturn: 0,
        inflation: 0.05,
        deathAges: { first: 43, second: 41 },
      },
    });
    // Spending is 1.05 × $30,000 = $31,500 in 2027 and 1.05² × $30,000 = $33,075 in 2028, all from non-registered,
    // leaving $110,250 there and $22,050 in the RRSP: $100,000 and $20,000 in today's dollars.
    const { whatsLeft } = runScenario(profile, scenario);
    expect(whatsLeft.amount).toBeCloseTo(120_000);
    expect(whatsLeft.rrsp).toBeCloseTo(20_000);
  });

  test("is the investments at the balance date when the last death is at its end", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 10_000 },
        },
        second: {
          born: { year: 1987, month: 8 },
          ...noInvestments,
          rrsp: { balance: 20_000 },
        },
      },
    });
    // Both die at the end of 2026.
    const scenario = exampleScenarioWith({
      assumptions: { deathAges: { first: 41, second: 39 } },
    });
    expect(runScenario(profile, scenario)).toMatchObject({
      years: [],
      whatsLeft: { amount: 30_000, rrsp: 20_000 },
    });
  });
});

// Every account empty, for a test that sets the balances it depends on.
const noInvestments = {
  rrsp: { balance: 0 },
  tfsa: { balance: 0 },
  nonRegistered: { balance: 0 },
};
