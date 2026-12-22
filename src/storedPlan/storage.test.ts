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

// One fictional stored plan for each schema version, as the text a browser stores.
const fixtures = import.meta.glob<string>(
  "/src/storedPlan/versions/*/fixture.json",
  { eager: true, query: "?raw", import: "default" },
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
      expect(loadStoredPlan(storageHolding(fixture)).status).toBe("opened");
    },
  );
});

describe("a copy from a newer version of the planner", () => {
  test("is refused as newer, not as damaged", () => {
    const newer = JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1 });
    expect(loadStoredPlan(storageHolding(newer)).status).toBe("newer");
  });
});

describe("a copy without a readable schema version", () => {
  test.each([
    ["null", "null"],
    ["a string", '"plan"'],
    ["an empty object", "{}"],
    ["version 0", '{"schemaVersion": 0}'],
    ["an array", "[]"],
  ])("is refused: %s", (_copy, text) => {
    expect(loadStoredPlan(storageHolding(text)).status).toBe("refused");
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
    const changedStoredPlan = changeStoredPlan(
      storage,
      storedPlan,
      {
        type: "scenarioRenamed",
        id: "a",
        name: "Retire early",
      },
      Date.UTC(2026, 11, 1),
    );
    expect(loadStoredPlan(storage)).toEqual({
      status: "opened",
      storedPlan: changedStoredPlan,
    });
  });
});

describe("a browser with nothing stored", () => {
  test("has no stored plan", () => {
    expect(loadStoredPlan(memoryStorage())).toEqual({ status: "none" });
  });
});

describe("a refused copy", () => {
  test.each([
    ["can't be read", '{"schemaVersion": 1, "plan": '],
    [
      "fails validation",
      JSON.stringify({ ...exampleStoredPlan, passphraseKey: "" }),
    ],
  ])("is left as it was when it %s", (_reason, text) => {
    const storage = storageHolding(text);
    expect(loadStoredPlan(storage).status).toBe("refused");
    expect(storage.text).toBe(text);
  });
});

// A browser's local storage, holding this text as the stored plan.
function storageHolding(text: string) {
  return { text, getItem: () => text };
}
