import { describe, expect, test } from "vitest";
import {
  bothDyingIn,
  bothRetired,
  exampleHouseholdProfileWith,
  newScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("a projection year", () => {
  test("carries how many months it covers, fewer than 12 when it starts after 1 January", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2026, month: 9 },
    });
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2028));
    expect(runScenario(householdProfile, scenario).years).toMatchObject([
      // October to December.
      { year: 2026, months: 3 },
      { year: 2027, months: 12 },
      { year: 2028, months: 12 },
    ]);
  });

  test("carries the part of the year's shortfall the investments couldn't pay", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: { partnerA: { nonRegistered: { balance: 100_000 } } },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2029), {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    // $60,000 in 2027 leaves $40,000 for 2028's $60,000, and nothing for 2029's.
    expect(runScenario(householdProfile, scenario).years).toMatchObject([
      { year: 2027, shortfallLeft: 0 },
      { year: 2028, shortfallLeft: 20_000 },
      { year: 2029, shortfallLeft: 60_000 },
    ]);
  });
});
