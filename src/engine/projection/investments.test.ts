import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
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
