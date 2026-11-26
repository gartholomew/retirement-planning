import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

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

  test("that empties an account leaves it at exactly $0 from then on", () => {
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
    const [, y2028, y2029] = runScenario(profile, scenario).years;
    // 2027's $62,400 of spending leaves about $60,700, and half a year's return on that is less than 2028's $64,896.
    const emptied = { nonRegistered: { end: 0 }, tfsa: { end: 0 } };
    expect(y2028?.people.first).toMatchObject(emptied);
    expect(y2028?.people.second).toMatchObject(emptied);
    const empty = {
      start: 0,
      contributions: 0,
      return: 0,
      withdrawals: 0,
      end: 0,
    };
    const stillEmpty = { nonRegistered: empty, tfsa: empty };
    expect(y2029?.people.first).toMatchObject(stillEmpty);
    expect(y2029?.people.second).toMatchObject(stillEmpty);
  });
});
