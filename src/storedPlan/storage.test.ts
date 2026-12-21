import { describe, expect, test } from "vitest";
import { exampleStoredPlan } from "@/storedPlan/exampleStoredPlan";
import {
  exampleStoredPlanWith,
  savedScenarioWith,
} from "@/storedPlan/exampleStoredPlan.helpers.test";
import { SCHEMA_VERSION } from "@/storedPlan/migrations";
import {
  changeStoredPlan,
  loadStoredPlan,
  memoryStorage,
} from "@/storedPlan/storage";

// One fictional stored plan for each schema version.
const fixtures = import.meta.glob<unknown>(
  "/src/storedPlan/versions/*/fixture.json",
  { eager: true, import: "default" },
);

describe("a committed fixture", () => {
  test("exists for the current schema version", () => {
    expect(Object.keys(fixtures)).toContain(
      `/src/storedPlan/versions/v${String(SCHEMA_VERSION)}/fixture.json`,
    );
  });

  test.each(Object.entries(fixtures))(
    "%s opens through the upgrades",
    (_path, fixture) => {
      expect(
        loadStoredPlan(storageHolding(JSON.stringify(fixture))).status,
      ).toBe("opened");
    },
  );
});

describe("a copy from a newer version of the planner", () => {
  test("is refused as newer, not as damaged", () => {
    const newer = { schemaVersion: SCHEMA_VERSION + 1 };
    expect(loadStoredPlan(storageHolding(JSON.stringify(newer))).status).toBe(
      "newer",
    );
  });
});

describe("a copy without a readable schema version", () => {
  test.each([
    ["null", null],
    ["a string", "plan"],
    ["an empty object", {}],
    ["version 0", { schemaVersion: 0 }],
    ["an array", []],
  ])("is refused: %s", (_copy, data) => {
    expect(loadStoredPlan(storageHolding(JSON.stringify(data))).status).toBe(
      "refused",
    );
  });
});

describe("the example household", () => {
  test("opens, with something in every part of the profile", () => {
    expect(
      loadStoredPlan(storageHolding(JSON.stringify(exampleStoredPlan))).status,
    ).toBe("opened");
    const { people, mortgage } = exampleStoredPlan.plan.householdProfile;
    const both = Object.values(people);
    for (const person of both) {
      expect(person.cppEarningsTable).toMatch(/^Year\s+Your contributions/);
      for (const account of [person.rrsp, person.tfsa, person.nonRegistered]) {
        expect(account.balance).toBeGreaterThan(0);
      }
    }
    expect(mortgage).not.toBeNull();
    expect(both.filter((person) => person.employerShares)).toHaveLength(1);
  });
});

describe("a change to the stored plan", () => {
  test("is saved before it's returned", () => {
    const storage = memoryStorage();
    const storedPlan = exampleStoredPlanWith({
      plan: {
        scenarios: [savedScenarioWith({ id: "a", name: "Retire at 65" })],
      },
    });
    const changedStoredPlan = changeStoredPlan(storage, storedPlan, {
      type: "scenarioRenamed",
      id: "a",
      name: "Retire early",
    });
    expect(loadStoredPlan(storage)).toEqual({
      status: "opened",
      storedPlan: changedStoredPlan,
    });
  });
});

describe("loading a stored plan", () => {
  test("with nothing stored finds none", () => {
    expect(loadStoredPlan(memoryStorage())).toEqual({ status: "none" });
  });

  test.each([
    ["can't be read", '{"schemaVersion": 1, "plan": '],
    [
      "fails validation",
      JSON.stringify({ ...exampleStoredPlan, passphraseKey: "" }),
    ],
  ])(
    "refuses a stored copy that %s and leaves it untouched",
    (_reason, text) => {
      const storage = storageHolding(text);
      expect(loadStoredPlan(storage).status).toBe("refused");
      expect(storage.text).toBe(text);
    },
  );
});

// A browser's local storage, holding this text as the stored plan.
function storageHolding(text: string) {
  return { text, getItem: () => text };
}
