import { describe, expect, test } from "vitest";
import { newScenario } from "@/engine";
import {
  exampleProfileWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import { memoryStorage } from "@/storedPlan/storage";
import { StoredPlanStore } from "@/storedPlan/storedPlanStore";

const balanceDate = { year: 2026, month: 11 };

describe("a new stored plan", () => {
  test.each([
    ["without a mortgage", null],
    ["with a mortgage", fcacExampleMortgage],
  ])("opens on the next load, %s", (_case, mortgage) => {
    const storage = memoryStorage();
    const store = new StoredPlanStore(storage);
    store.startStoredPlan(exampleProfileWith({ balanceDate, mortgage }));
    expect(store.storedPlanCopy.status).toBe("opened");
    expect(new StoredPlanStore(storage).storedPlanCopy).toEqual(
      store.storedPlanCopy,
    );
  });

  test("with a refused household profile is never saved", () => {
    const storage = memoryStorage();
    // Spending must be a number.
    const refusedProfile = exampleProfileWith({
      balanceDate,
      spendingWhileWorking: Number.NaN,
    });
    expect(() => {
      new StoredPlanStore(storage).startStoredPlan(refusedProfile);
    }).toThrow(/spendingWhileWorking/);
    expect(new StoredPlanStore(storage).storedPlanCopy).toEqual({
      status: "none",
    });
  });

  test("holds one scenario, Scenario 1, at the new-scenario defaults", () => {
    const householdProfile = exampleProfileWith({ balanceDate });
    const anyId: unknown = expect.any(String);
    const store = new StoredPlanStore(memoryStorage());
    store.startStoredPlan(householdProfile);
    expect(store.storedPlanCopy).toHaveProperty("storedPlan.plan", {
      householdProfile,
      scenarios: [
        {
          id: anyId,
          name: "Scenario 1",
          ...newScenario(householdProfile),
        },
      ],
    });
  });
});
