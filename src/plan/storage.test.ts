import { describe, expect, test } from "vitest";
import { examplePlan } from "@/plan/examplePlan";
import { examplePlanWith } from "@/plan/examplePlan.helpers.test";
import { SCHEMA_VERSION } from "@/plan/migrations";
import { loadPlan, openStoredPlan, savePlan } from "@/plan/storage";

// One fictional stored plan for each schema version.
const fixtures = import.meta.glob<unknown>(
  "/src/plan/versions/*/fixture.json",
  { eager: true, import: "default" },
);

describe("a committed fixture", () => {
  test("exists for the current schema version", () => {
    expect(Object.keys(fixtures)).toContain(
      `/src/plan/versions/v${String(SCHEMA_VERSION)}/fixture.json`,
    );
  });

  test.each(Object.entries(fixtures))(
    "%s opens through the upgrades",
    (_path, fixture) => {
      expect(openStoredPlan(fixture).status).toBe("opened");
    },
  );
});

describe("a copy from a newer version of the planner", () => {
  test("is refused as newer, not as damaged", () => {
    expect(openStoredPlan({ schemaVersion: SCHEMA_VERSION + 1 }).status).toBe(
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
    expect(openStoredPlan(data).status).toBe("refused");
  });
});

describe("the example household", () => {
  test("opens, with something in every part of the profile", () => {
    expect(openStoredPlan(examplePlan).status).toBe("opened");
    const { people, mortgage } = examplePlan.plan.householdProfile;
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

describe("saving a plan", () => {
  test("and loading it gives it back unchanged", () => {
    const storage = storageHolding(null);
    savePlan(storage, examplePlan);
    expect(loadPlan(storage)).toEqual({
      status: "opened",
      storedPlan: examplePlan,
    });
  });

  test("that fails validation throws, so storage keeps one the next load opens", () => {
    const storage = storageHolding(JSON.stringify(examplePlan));
    const broken = examplePlanWith({
      plan: { householdProfile: { spendingWhileWorking: Number.NaN } },
    });
    expect(() => {
      savePlan(storage, broken);
    }).toThrow();
    expect(storage.text).toBe(JSON.stringify(examplePlan));
  });
});

describe("loading a plan", () => {
  test("with nothing stored finds none", () => {
    expect(loadPlan(storageHolding(null))).toEqual({ status: "none" });
  });

  test.each([
    ["can't be read", '{"schemaVersion": 1, "plan": '],
    ["fails validation", JSON.stringify({ ...examplePlan, passphraseKey: "" })],
  ])(
    "refuses a stored copy that %s and leaves it untouched",
    (_reason, text) => {
      const storage = storageHolding(text);
      expect(loadPlan(storage).status).toBe("refused");
      expect(storage.text).toBe(text);
    },
  );
});

// A browser's local storage, holding one plan.
function storageHolding(text: string | null) {
  const storage = {
    text,
    getItem: () => storage.text,
    setItem: (_key: string, value: string) => {
      storage.text = value;
    },
  };
  return storage;
}
