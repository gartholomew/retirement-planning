import { expect, test } from "vitest";
import v1Fixture from "@/plan/versions/v1/fixture.json";
import v2Fixture from "@/plan/versions/v2/fixture.json";
import { upgrade } from "@/plan/versions/v2/upgrade";

test("version 1's fixture upgrades to exactly version 2's", () => {
  expect(upgrade.apply(v1Fixture)).toEqual(v2Fixture);
});

test("solving for the date becomes the earliest retirement date as the headline", () => {
  // Version 1's fixture has no scenario solving for the date.
  const { plan } = v1Fixture;
  const solvingForDate = {
    ...v1Fixture,
    plan: {
      ...plan,
      scenarios: plan.scenarios.map((scenario) => ({
        ...scenario,
        solveFor: "date",
      })),
    },
  };
  expect(upgrade.apply(solvingForDate)).toMatchObject({
    plan: {
      scenarios: plan.scenarios.map(() => ({
        headline: "earliestRetirementDate",
      })),
    },
  });
});

test("a plan it can't read is left for the current schema to refuse", () => {
  expect(upgrade.apply({ schemaVersion: 1 })).toEqual({ schemaVersion: 1 });
});
