import { expect, test } from "vitest";
import { SCHEMA_VERSION } from "@/plan/migrations";
import { openStoredPlan } from "@/plan/storage";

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
