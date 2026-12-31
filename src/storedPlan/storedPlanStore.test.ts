import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { exampleHouseholdProfileWith } from "@/engine/exampleHousehold.helpers.test";
import { exampleStoredPlan } from "@/storedPlan/exampleStoredPlan";
import {
  examplePassphraseKey,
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

const storageWithNoPlanToOpen = [
  ["there's none", null],
  ["it's newer", newerText],
  ["it's refused", refusedText],
] as const;

describe("a change", () => {
  test("is saved before subscribers hear of it", () => {
    const storage = memoryStorage();
    const store = new StoredPlanStore(storage);
    store.startStoredPlan(exampleHouseholdProfileWith({}));
    const savedStoredPlanStates: unknown[] = [];
    store.subscribe(() => {
      savedStoredPlanStates.push(new StoredPlanStore(storage).storedPlanState);
    });
    store.changeStoredPlan({
      type: "scenarioAdded",
      id: "b",
      scenario: second,
    });
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.plan.scenarios.length",
      2,
    );
    expect(savedStoredPlanStates).toEqual([store.storedPlanState]);
  });

  test("applies to the latest stored plan, so a share saved after a later change keeps that change", () => {
    const store = inMemoryStoreOf(storedPlan);
    store.changeStoredPlan({ type: "scenarioDeleted", id: "b" });
    // The plan link carries the plan from before the deletion.
    store.changeStoredPlan({
      type: "planShared",
      share: { at: Date.UTC(2026, 11, 1), plan: storedPlan.plan },
    });
    expect(store.storedPlanState).toHaveProperty("storedPlan.plan.scenarios", [
      first,
    ]);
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

describe("a failed save", () => {
  test("leaves the change open, with storage marked as failing", () => {
    const storage = storageHolding(JSON.stringify(storedPlan));
    const store = new StoredPlanStore(storage);
    storage.isFull = true;
    store.changeStoredPlan(renaming);
    expect(store.storedPlanState).toMatchObject({
      status: "opened",
      storedPlan: { plan: { scenarios: [{ name: "Retire early" }, second] } },
    });
    expect(store.isStorageFailing).toBe(true);
  });

  test("marks storage as failing before subscribers hear of the change", () => {
    const storage = storageHolding(JSON.stringify(storedPlan));
    const store = new StoredPlanStore(storage);
    const seenIsStorageFailingValues: boolean[] = [];
    store.subscribe(() => {
      seenIsStorageFailingValues.push(store.isStorageFailing);
    });
    storage.isFull = true;
    store.changeStoredPlan(renaming);
    expect(seenIsStorageFailingValues).toEqual([true]);
  });

  test("is made up for by the next change's save, which has both changes", () => {
    const storage = storageHolding(JSON.stringify(storedPlan));
    const store = new StoredPlanStore(storage);
    storage.isFull = true;
    store.changeStoredPlan(renaming);
    storage.isFull = false;
    store.changeStoredPlan({ type: "scenarioDeleted", id: "b" });
    expect(store.isStorageFailing).toBe(false);
    expect(new StoredPlanStore(storage).storedPlanState).toHaveProperty(
      "storedPlan.plan.scenarios",
      [{ ...first, name: "Retire early" }],
    );
  });

  test("at the end of household setup still opens the new stored plan, with storage marked as failing", () => {
    const storage = storageHolding(null);
    storage.isFull = true;
    const store = new StoredPlanStore(storage);
    const householdProfile = exampleHouseholdProfileWith({});
    store.startStoredPlan(householdProfile);
    expect(store.storedPlanState).toMatchObject({
      status: "opened",
      storedPlan: { plan: { householdProfile } },
    });
    expect(store.isStorageFailing).toBe(true);
  });

  test("of a plan from a link still opens it, with storage marked as failing", () => {
    const storage = storageHolding(null);
    storage.isFull = true;
    const store = new StoredPlanStore(storage);
    store.takeStoredPlanFromLink(storedPlan);
    expect(store.storedPlanState).toEqual({
      status: "opened",
      storedPlan,
    });
    expect(store.isStorageFailing).toBe(true);
  });
});

describe("a change with no stored plan open", () => {
  test.each(storageWithNoPlanToOpen)("throws, when %s", (_case, text) => {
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
      store.startStoredPlan(exampleHouseholdProfileWith({}));
    }).toThrow("already has a stored plan");
    expect(storage.text).toBe(text);
  });
});

describe("a stored plan with refusals", () => {
  test("throws rather than open, even when storage is full", () => {
    const storage = storageHolding(null);
    storage.isFull = true;
    const store = new StoredPlanStore(storage);
    expect(() => {
      store.startStoredPlan(
        // Spending must be a number.
        exampleHouseholdProfileWith({ spendingWhileWorking: Number.NaN }),
      );
    }).toThrow("The stored plan has refusals");
    expect(store.storedPlanState.status).toBe("none");
  });
});

describe("taking a link's plan", () => {
  const storedPlanFromLink = exampleStoredPlanWith({
    plan: { scenarios: [second] },
    passphraseKey: examplePassphraseKey,
  });

  test.each([
    ["no stored plan is here", null],
    ["a stored plan is here", JSON.stringify(storedPlan)],
    ["a refused stored plan is here", refusedText],
  ])("saves the stored plan opened from the link, when %s", (_case, text) => {
    const storage = storageHolding(text);
    const store = new StoredPlanStore(storage);
    store.takeStoredPlanFromLink(storedPlanFromLink);
    expect(store.storedPlanState).toEqual({
      status: "opened",
      storedPlan: storedPlanFromLink,
    });
    expect(new StoredPlanStore(storage).storedPlanState).toEqual(
      store.storedPlanState,
    );
  });

  test("never overwrites a newer stored plan", () => {
    const storage = storageHolding(newerText);
    const store = new StoredPlanStore(storage);
    expect(() => {
      store.takeStoredPlanFromLink(storedPlanFromLink);
    }).toThrow("from a newer version");
    expect(storage.text).toBe(newerText);
  });
});

describe("removing the stored plan", () => {
  test("leaves nothing in storage, not even the key made from the plan passphrase", () => {
    const storage = storageHolding(
      JSON.stringify({
        ...storedPlan,
        passphraseKey: examplePassphraseKey,
      }),
    );
    const store = new StoredPlanStore(storage);
    const subscriber = vi.fn();
    store.subscribe(subscriber);
    store.removeStoredPlan();
    expect(storage.text).toBeNull();
    expect(store.storedPlanState).toEqual({
      status: "none",
      isStorageBlocked: false,
    });
    expect(subscriber).toHaveBeenCalledOnce();
  });

  test("ends the storage failure a full storage caused", () => {
    const storage = storageHolding(JSON.stringify(storedPlan));
    const store = new StoredPlanStore(storage);
    storage.isFull = true;
    store.changeStoredPlan(renaming);
    store.removeStoredPlan();
    expect(store.isStorageFailing).toBe(false);
  });

  test.each(storageWithNoPlanToOpen)(
    "throws and leaves storage as it was, when %s",
    (_case, text) => {
      const storage = storageHolding(text);
      const store = new StoredPlanStore(storage);
      expect(() => {
        store.removeStoredPlan();
      }).toThrow("no stored plan is open");
      expect(storage.text).toBe(text);
    },
  );
});

describe("blocked storage", () => {
  beforeEach(() => {
    vi.stubGlobal("window", new EventTarget());
    // A browser that blocks storage throws as soon as a page reads `localStorage`.
    vi.spyOn(globalThis, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("", "SecurityError");
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const blockedStoredPlanState = { status: "none", isStorageBlocked: true };

  test("is told apart from storage with no stored plan", () => {
    expect(StoredPlanStore.openFromBrowser().storedPlanState).toEqual(
      blockedStoredPlanState,
    );
  });

  test("still opens a new stored plan and its changes, with storage marked as failing", () => {
    const store = StoredPlanStore.openFromBrowser();
    store.startStoredPlan(exampleHouseholdProfileWith({}));
    store.changeStoredPlan({
      type: "scenarioAdded",
      id: "b",
      scenario: second,
    });
    expect(store.storedPlanState).toMatchObject({
      status: "opened",
      storedPlan: { plan: { scenarios: [{ name: "Scenario 1" }, second] } },
    });
    expect(store.isStorageFailing).toBe(true);
  });

  test("unblocked while the page is open, keeps the stored plan the page couldn't open", () => {
    const store = StoredPlanStore.openFromBrowser();
    const storage = storageHolding(JSON.stringify(storedPlan));
    vi.stubGlobal("localStorage", storage);
    store.startStoredPlan(exampleHouseholdProfileWith({}));
    expect(store.isStorageFailing).toBe(true);
    expect(storage.text).toBe(JSON.stringify(storedPlan));
  });

  test("that refuses only once it's read, then is unblocked, keeps the stored plan the page couldn't open", () => {
    const storage = storageHolding(JSON.stringify(storedPlan));
    const getItem = vi.spyOn(storage, "getItem").mockImplementation(() => {
      throw new DOMException("", "SecurityError");
    });
    vi.stubGlobal("localStorage", storage);
    const store = StoredPlanStore.openFromBrowser();
    getItem.mockRestore();
    store.startStoredPlan(exampleHouseholdProfileWith({}));
    expect(storage.text).toBe(JSON.stringify(storedPlan));
  });

  test("still lets the household remove the plan from the open page", () => {
    const store = StoredPlanStore.openFromBrowser();
    store.startStoredPlan(exampleHouseholdProfileWith({}));
    store.removeStoredPlan();
    expect(store.storedPlanState).toEqual(blockedStoredPlanState);
  });
});

describe("a change another tab makes", () => {
  const storage = storageHolding(null);

  beforeEach(() => {
    storage.text = JSON.stringify(storedPlan);
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("window", new EventTarget());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // What the browser does in this tab when another tab changes local storage. The key is null when that tab clears it.
  const changeInAnotherTab = (
    text: string | null,
    key: string | null = "plan",
  ) => {
    storage.text = text;
    window.dispatchEvent(Object.assign(new Event("storage"), { key }));
  };

  const third = savedScenarioWith({ id: "c", name: "Part-time" });
  const changedStoredPlan = exampleStoredPlanWith({
    plan: { scenarios: [first, second, third] },
  });

  test("opens the plan as changed", () => {
    const store = StoredPlanStore.openFromBrowser();
    changeInAnotherTab(JSON.stringify(changedStoredPlan));
    expect(store.storedPlanState).toEqual({
      status: "opened",
      storedPlan: changedStoredPlan,
    });
  });

  test("is passed on to subscribers", () => {
    const store = StoredPlanStore.openFromBrowser();
    const subscriber = vi.fn();
    store.subscribe(subscriber);
    changeInAnotherTab(JSON.stringify(changedStoredPlan));
    expect(subscriber).toHaveBeenCalledOnce();
  });

  test("is kept by an edit made after it", () => {
    const store = StoredPlanStore.openFromBrowser();
    changeInAnotherTab(JSON.stringify(changedStoredPlan));
    store.changeStoredPlan(renaming);
    expect(new StoredPlanStore(storage).storedPlanState).toHaveProperty(
      "storedPlan.plan.scenarios",
      [{ ...first, name: "Retire early" }, second, third],
    );
  });

  test("replaces a change this tab couldn't save", () => {
    const store = StoredPlanStore.openFromBrowser();
    storage.isFull = true;
    store.changeStoredPlan(renaming);
    storage.isFull = false;
    changeInAnotherTab(JSON.stringify(changedStoredPlan));
    expect(store.storedPlanState).toEqual({
      status: "opened",
      storedPlan: changedStoredPlan,
    });
    expect(store.isStorageFailing).toBe(false);
  });

  test("opens the plan another tab's setup finished with", () => {
    storage.text = null;
    const store = StoredPlanStore.openFromBrowser();
    changeInAnotherTab(JSON.stringify(storedPlan));
    expect(store.storedPlanState).toEqual({
      status: "opened",
      storedPlan,
    });
  });

  test.each([
    ["removed", "plan"],
    ["cleared with everything else in local storage", null],
  ])("leaves no stored plan open once it's %s", (_case, key) => {
    const store = StoredPlanStore.openFromBrowser();
    changeInAnotherTab(null, key);
    expect(store.storedPlanState).toEqual({
      status: "none",
      isStorageBlocked: false,
    });
  });

  test("finds a newer stored plan, saved by a newer version of the planner", () => {
    const store = StoredPlanStore.openFromBrowser();
    changeInAnotherTab(newerText);
    expect(store.storedPlanState).toEqual({ status: "newer" });
  });

  test("to something else in local storage leaves the same stored plan open", () => {
    const store = StoredPlanStore.openFromBrowser();
    const storedPlanStateBefore = store.storedPlanState;
    changeInAnotherTab(storage.text, "colorScheme");
    expect(store.storedPlanState).toBe(storedPlanStateBefore);
  });

  test("never reaches a store held in memory, such as the example household's", () => {
    const store = inMemoryStoreOf(exampleStoredPlan);
    changeInAnotherTab(JSON.stringify(changedStoredPlan));
    expect(store.storedPlanState).toEqual({
      status: "opened",
      storedPlan: exampleStoredPlan,
    });
  });
});
