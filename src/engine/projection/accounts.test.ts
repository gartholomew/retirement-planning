import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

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

// Every account empty, for a test that sets the balances it depends on.
const noInvestments = {
  rrsp: { balance: 0 },
  tfsa: { balance: 0 },
  nonRegistered: { balance: 0 },
};
