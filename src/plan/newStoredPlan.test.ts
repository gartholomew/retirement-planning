import { describe, expect, test } from "vitest";
import { newScenario } from "@/engine";
import {
  exampleProfileWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import { newStoredPlan } from "@/plan/newStoredPlan";
import { openStoredPlan } from "@/plan/storage";

const balanceDate = { year: 2026, month: 11 };

describe("a new stored plan", () => {
  test.each([
    ["without a mortgage", null],
    ["with a mortgage", fcacExampleMortgage],
  ])("opens through the load boundary, %s", (_case, mortgage) => {
    const storedPlan = newStoredPlan(
      exampleProfileWith({ balanceDate, mortgage }),
      "first",
    );
    expect(openStoredPlan(storedPlan)).toEqual({
      status: "opened",
      storedPlan,
    });
  });

  test("holds one scenario, Scenario 1, at the new-scenario defaults", () => {
    const householdProfile = exampleProfileWith({ balanceDate });
    expect(newStoredPlan(householdProfile, "first").plan).toEqual({
      householdProfile,
      scenarios: [
        { id: "first", name: "Scenario 1", ...newScenario(householdProfile) },
      ],
    });
  });
});
