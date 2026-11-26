import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("a household year", () => {
  test("carries the part of the year's shortfall the investments couldn't pay", () => {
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
    // $60,000 in 2027 leaves $40,000 for 2028's $60,000, and nothing for 2029's.
    expect(runScenario(profile, scenario).years).toMatchObject([
      { year: 2027, shortfallLeft: 0 },
      { year: 2028, shortfallLeft: 20_000 },
      { year: 2029, shortfallLeft: 60_000 },
    ]);
  });
});
