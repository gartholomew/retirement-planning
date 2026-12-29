import { describe, expect, test } from "vitest";
import {
  bothDyingIn,
  bothRetired,
  exampleProfileWith,
  newScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("a household year", () => {
  test("carries the part of the year's shortfall the investments couldn't pay", () => {
    const profile = exampleProfileWith(bothRetired, noInvestments, {
      balanceDate: { year: 2026, month: 12 },
      people: { partnerA: { nonRegistered: { balance: 100_000 } } },
    });
    const scenario = newScenarioWith(profile, bothDyingIn(2029), {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    // $60,000 in 2027 leaves $40,000 for 2028's $60,000, and nothing for 2029's.
    expect(runScenario(profile, scenario).years).toMatchObject([
      { year: 2027, shortfallLeft: 0 },
      { year: 2028, shortfallLeft: 20_000 },
      { year: 2029, shortfallLeft: 60_000 },
    ]);
  });
});
