import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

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
