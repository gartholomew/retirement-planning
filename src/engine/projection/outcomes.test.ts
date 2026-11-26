import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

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

  test("is exactly $0 in the year the money runs out when the investments earn a return", () => {
    // Uneven balances, so splitting a withdrawal between the partners rounds.
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 70_001 },
          tfsa: { balance: 13_337 },
        },
        second: {
          retired: true,
          born: { year: 1987, month: 8 },
          ...noInvestments,
          nonRegistered: { balance: 29_999 },
          tfsa: { balance: 7_123 },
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
        investmentReturn: 0.03,
        inflation: 0.04,
        deathAges: { first: 44, second: 42 },
      },
    });
    // 2027's $62,400 of spending leaves about $60,700, and half a year's return on that is less than 2028's $64,896.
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
