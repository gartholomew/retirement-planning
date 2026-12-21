import { describe, expect, test } from "vitest";
import { newScenario } from "@/engine";
import {
  exampleProfileWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import {
  loadStoredPlan,
  memoryStorage,
  startStoredPlan,
} from "@/storedPlan/storage";

const balanceDate = { year: 2026, month: 11 };

describe("a new stored plan", () => {
  test.each([
    ["without a mortgage", null],
    ["with a mortgage", fcacExampleMortgage],
  ])("opens on the next load, %s", (_case, mortgage) => {
    const storage = memoryStorage();
    const storedPlan = startStoredPlan(
      storage,
      exampleProfileWith({ balanceDate, mortgage }),
      "first",
    );
    expect(loadStoredPlan(storage)).toEqual({
      status: "opened",
      storedPlan,
    });
  });

  test("with a refused household profile is never saved over the one storage holds", () => {
    const storage = memoryStorage();
    const savedStoredPlan = startStoredPlan(
      storage,
      exampleProfileWith({ balanceDate }),
      "first",
    );
    // Spending must be a number.
    const refusedProfile = exampleProfileWith({
      balanceDate,
      spendingWhileWorking: Number.NaN,
    });
    expect(() => startStoredPlan(storage, refusedProfile, "second")).toThrow(
      /spendingWhileWorking/,
    );
    expect(loadStoredPlan(storage)).toEqual({
      status: "opened",
      storedPlan: savedStoredPlan,
    });
  });

  test("holds one scenario, Scenario 1, at the new-scenario defaults", () => {
    const householdProfile = exampleProfileWith({ balanceDate });
    expect(
      startStoredPlan(memoryStorage(), householdProfile, "first").plan,
    ).toEqual({
      householdProfile,
      scenarios: [
        { id: "first", name: "Scenario 1", ...newScenario(householdProfile) },
      ],
    });
  });
});
