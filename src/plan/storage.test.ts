import { expect, test } from "vitest";
import { examplePlan } from "@/plan/examplePlan";
import { SCHEMA_VERSION } from "@/plan/migrations";
import { loadPlan, openStoredPlan, savePlan } from "@/plan/storage";

// One fictional stored plan for each schema version.
const fixtures = import.meta.glob<unknown>(
  "/src/plan/versions/*/fixture.json",
  { eager: true, import: "default" },
);

test("every committed fixture opens through the upgrades", () => {
  expect(Object.keys(fixtures)).toContain(
    `/src/plan/versions/v${String(SCHEMA_VERSION)}/fixture.json`,
  );
  for (const fixture of Object.values(fixtures)) {
    expect(openStoredPlan(fixture).kind).toBe("opened");
  }
});

test("a copy from a newer version of the planner is refused as newer, not as damaged", () => {
  expect(openStoredPlan({ schemaVersion: SCHEMA_VERSION + 1 }).kind).toBe(
    "newer",
  );
});

test("a copy without a readable schema version is refused", () => {
  for (const data of [null, "plan", {}, { schemaVersion: 0 }, []]) {
    expect(openStoredPlan(data).kind).toBe("refused");
  }
});

test("the example household opens, with something in every part of the profile", () => {
  expect(openStoredPlan(examplePlan).kind).toBe("opened");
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

test("a saved plan loads back unchanged", () => {
  const storage = storageHolding(null);
  savePlan(storage, examplePlan);
  expect(loadPlan(storage)).toEqual({
    kind: "opened",
    storedPlan: examplePlan,
  });
});

test("with nothing stored there's no plan to open", () => {
  expect(loadPlan(storageHolding(null))).toBeNull();
});

test("a stored copy that can't be read or fails validation is refused and left untouched", () => {
  const unreadable = '{"schemaVersion": 1, "plan": ';
  const invalid = JSON.stringify({ ...examplePlan, passphraseKey: "" });
  for (const text of [unreadable, invalid]) {
    const storage = storageHolding(text);
    expect(loadPlan(storage)?.kind).toBe("refused");
    expect(storage.text).toBe(text);
  }
});

test("a plan that fails validation is never saved, so storage keeps one the next load opens", () => {
  const storage = storageHolding(JSON.stringify(examplePlan));
  const broken = structuredClone(examplePlan);
  broken.plan.householdProfile.spendingWhileWorking = Number.NaN;
  expect(() => {
    savePlan(storage, broken);
  }).toThrow();
  expect(storage.text).toBe(JSON.stringify(examplePlan));
});
