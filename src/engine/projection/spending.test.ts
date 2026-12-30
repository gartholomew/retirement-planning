import { describe, expect, test } from "vitest";
import {
  bothWorking,
  exampleHouseholdProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("the household's spending", () => {
  const spendingWhileWorking = 50_000;
  const retirementSpending = 40_000;

  test("is spending while working until the first retirement date, then retirement spending", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking,
    });
    const scenario = newScenarioWith(householdProfile, {
      levers: {
        retirementSpending,
        people: {
          partnerA: { plannedRetirementYear: 2031 },
          partnerB: { plannedRetirementYear: 2029 },
        },
      },
      assumptions: { inflation: 0 },
    });
    const [, y2028, y2029] = runScenario(householdProfile, scenario).years;
    expect(y2028).toMatchObject({ year: 2028, spending: 50_000 });
    expect(y2029).toMatchObject({ year: 2029, spending: 40_000 });
  });

  test("stays flat in today's dollars", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking,
    });
    const scenario = newScenarioWith(householdProfile, {
      levers: {
        people: {
          partnerA: { plannedRetirementYear: 2050 },
          partnerB: { plannedRetirementYear: 2050 },
        },
      },
      assumptions: { inflation: 0.05 },
    });
    const [y2027] = runScenario(householdProfile, scenario).years;
    // 1.05 × $50,000
    expect(y2027?.spending).toBeCloseTo(52_500);
  });

  test("is scaled to the opening year's months", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 9 },
      spendingWhileWorking,
    });
    const scenario = newScenarioWith(householdProfile, {
      levers: {
        people: {
          partnerA: { plannedRetirementYear: 2050 },
          partnerB: { plannedRetirementYear: 2050 },
        },
      },
    });
    const [y2026] = runScenario(householdProfile, scenario).years;
    // October to December: 3/12 × $50,000
    expect(y2026?.spending).toBe(12_500);
  });
});
