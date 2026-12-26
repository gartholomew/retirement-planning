import { describe, expect, test } from "vitest";
import { exampleStoredPlan } from "@/storedPlan/exampleStoredPlan";
import { examplePassphraseKey } from "@/storedPlan/exampleStoredPlan.helpers.test";
import { SCHEMA_VERSION } from "@/storedPlan/migrations";
import { storageHolding } from "@/storedPlan/storage.helpers.test";
import type { PassphraseKey } from "@/storedPlan/storedPlanSchema";
import { StoredPlanStore } from "@/storedPlan/storedPlanStore";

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
      expect(
        new StoredPlanStore(storageHolding(fixture)).storedPlanCopy.status,
      ).toBe("opened");
    },
  );
});

describe("a copy from a newer version of the planner", () => {
  test("is refused as newer, not as damaged", () => {
    const newer = JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1 });
    expect(
      new StoredPlanStore(storageHolding(newer)).storedPlanCopy.status,
    ).toBe("newer");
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
    expect(
      new StoredPlanStore(storageHolding(text)).storedPlanCopy.status,
    ).toBe("refused");
  });
});

describe("the example household", () => {
  test("opens, with something in every part of the profile", () => {
    expect(
      new StoredPlanStore(storageHolding(JSON.stringify(exampleStoredPlan)))
        .storedPlanCopy.status,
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

describe("a browser with nothing stored", () => {
  test("has no stored plan", () => {
    expect(new StoredPlanStore(storageHolding(null)).storedPlanCopy).toEqual({
      status: "none",
    });
  });
});

describe("a refused copy", () => {
  test.each([
    ["can't be read", '{"schemaVersion": 1, "plan": '],
    [
      "fails validation",
      JSON.stringify({ ...exampleStoredPlan, passphraseKey: "" }),
    ],
    // 16 bytes is an AES-128 key, and AES has no 33-byte key. In base64url, they're 22 and 44 characters.
    ["has a 16-byte key", copyWithPassphraseKey({ key: "A".repeat(22) })],
    ["has a 33-byte key", copyWithPassphraseKey({ key: "A".repeat(44) })],
    // In base64url, 15 bytes are 20 characters and 17 bytes are 23.
    ["has a 15-byte salt", copyWithPassphraseKey({ salt: "A".repeat(20) })],
    ["has a 17-byte salt", copyWithPassphraseKey({ salt: "A".repeat(23) })],
  ])("is left as it was when it %s", (_reason, text) => {
    const storage = storageHolding(text);
    expect(new StoredPlanStore(storage).storedPlanCopy.status).toBe("refused");
    expect(storage.text).toBe(text);
  });
});

/** The example stored plan's copy, with a passphrase key that has these facts. */
function copyWithPassphraseKey(facts: Partial<PassphraseKey>) {
  return JSON.stringify({
    ...exampleStoredPlan,
    passphraseKey: { ...examplePassphraseKey, ...facts },
  });
}
