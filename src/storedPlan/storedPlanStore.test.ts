import { afterEach, describe, expect, test, vi } from "vitest";
import { exampleProfileWith } from "@/engine/exampleHousehold.helpers.test";
import {
  exampleStoredPlanWith,
  savedScenarioWith,
} from "@/storedPlan/exampleStoredPlan.helpers.test";
import { SCHEMA_VERSION } from "@/storedPlan/migrations";
import { memoryStorage } from "@/storedPlan/storage";
import { storageHolding } from "@/storedPlan/storage.helpers.test";
import { inMemoryStoreOf, StoredPlanStore } from "@/storedPlan/storedPlanStore";

const first = savedScenarioWith({ id: "a", name: "Retire at 65" });
const second = savedScenarioWith({ id: "b", name: "Scenario 2" });
const storedPlan = exampleStoredPlanWith({
  plan: { scenarios: [first, second] },
});
const renaming = {
  type: "scenarioRenamed",
  id: "a",
  name: "Retire early",
} as const;

// What storage holds when this version of the planner can't open its stored plan.
const newerText = JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1 });
const refusedText = "{}";

describe("a change", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("is saved before subscribers hear of it", () => {
    const storage = memoryStorage();
    const store = new StoredPlanStore(storage);
    store.startStoredPlan(exampleProfileWith({}));
    const savedCopies: unknown[] = [];
    store.subscribe(() => {
      savedCopies.push(new StoredPlanStore(storage).storedPlanCopy);
    });
    store.changeStoredPlan({
      type: "scenarioAdded",
      id: "b",
      scenario: second,
    });
    expect(store.storedPlanCopy).toHaveProperty(
      "storedPlan.plan.scenarios.length",
      2,
    );
    expect(savedCopies).toEqual([store.storedPlanCopy]);
  });

  test("applies to the latest stored plan, so a share saved after a later change keeps that change", () => {
    const store = inMemoryStoreOf(storedPlan);
    store.changeStoredPlan({ type: "scenarioDeleted", id: "b" });
    const sharedAt = Date.UTC(2026, 11, 1);
    vi.useFakeTimers({ now: sharedAt });
    // The plan link carries the plan from before the deletion.
    store.changeStoredPlan({ type: "planShared", sharedPlan: storedPlan.plan });
    expect(store.storedPlanCopy).toMatchObject({
      storedPlan: {
        plan: { scenarios: [first] },
        lastShare: { at: sharedAt, plan: storedPlan.plan },
      },
    });
  });

  test("that can't be saved leaves the stored plan as it was, and throws the storage's error", () => {
    const storage = memoryStorage();
    const store = new StoredPlanStore(storage);
    store.startStoredPlan(exampleProfileWith({}));
    const copyBefore = store.storedPlanCopy;
    const subscriber = vi.fn();
    store.subscribe(subscriber);
    storage.setItem = () => {
      throw new DOMException("", "QuotaExceededError");
    };
    expect(() => {
      store.changeStoredPlan({
        type: "scenarioAdded",
        id: "b",
        scenario: second,
      });
    }).toThrow(DOMException);
    expect(store.storedPlanCopy).toBe(copyBefore);
    expect(subscriber).not.toHaveBeenCalled();
  });

  test("isn't passed on to a subscriber that has unsubscribed", () => {
    const store = inMemoryStoreOf(storedPlan);
    const subscriber = vi.fn();
    const unsubscribe = store.subscribe(subscriber);
    unsubscribe();
    store.changeStoredPlan(renaming);
    expect(subscriber).not.toHaveBeenCalled();
  });
});

describe("a change with no stored plan open", () => {
  test.each([
    ["there's none", null],
    ["it's newer", newerText],
    ["it's refused", refusedText],
  ])("throws, when %s", (_case, text) => {
    const store = new StoredPlanStore(storageHolding(text));
    expect(() => {
      store.changeStoredPlan(renaming);
    }).toThrow("no stored plan is open");
  });
});

describe("starting a new stored plan", () => {
  test.each([
    ["an open", JSON.stringify(storedPlan)],
    ["a newer", newerText],
    ["a refused", refusedText],
  ])("never overwrites %s stored plan", (_case, text) => {
    const storage = storageHolding(text);
    const store = new StoredPlanStore(storage);
    expect(() => {
      store.startStoredPlan(exampleProfileWith({}));
    }).toThrow("already has a stored plan");
    expect(storage.text).toBe(text);
  });
});
