import { afterEach, describe, expect, test, vi } from "vitest";
import { newScenario } from "@/engine";
import {
  exampleHouseholdProfileWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import { memoryStorage } from "@/storedPlan/storage";
import { StoredPlanStore } from "@/storedPlan/storedPlanStore";

const balanceDate = { year: 2026, month: 11 };

describe("a new stored plan", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test.each([
    ["without a mortgage", null],
    ["with a mortgage", fcacExampleMortgage],
  ])("opens on the next load, %s", (_case, mortgage) => {
    const storage = memoryStorage();
    const store = new StoredPlanStore(storage);
    store.startStoredPlan(
      exampleHouseholdProfileWith({ balanceDate, mortgage }),
    );
    expect(store.storedPlanCopy.status).toBe("opened");
    expect(new StoredPlanStore(storage).storedPlanCopy).toEqual(
      store.storedPlanCopy,
    );
  });

  test("with a refused household profile is never saved", () => {
    const storage = memoryStorage();
    // Spending must be a number.
    const refusedHouseholdProfile = exampleHouseholdProfileWith({
      balanceDate,
      spendingWhileWorking: Number.NaN,
    });
    expect(() => {
      new StoredPlanStore(storage).startStoredPlan(refusedHouseholdProfile);
    }).toThrow(/spendingWhileWorking/);
    expect(new StoredPlanStore(storage).storedPlanCopy).toEqual({
      status: "none",
    });
  });

  test("holds one scenario, Scenario 1, at the new-scenario defaults", () => {
    const householdProfile = exampleHouseholdProfileWith({ balanceDate });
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

  test("counts as last changed when it's started", () => {
    const startedAt = Date.UTC(2026, 10, 3);
    vi.useFakeTimers({ now: startedAt });
    const store = new StoredPlanStore(memoryStorage());
    store.startStoredPlan(exampleHouseholdProfileWith({ balanceDate }));
    expect(store.storedPlanCopy).toHaveProperty(
      "storedPlan.latestChangeAt",
      startedAt,
    );
  });
});
