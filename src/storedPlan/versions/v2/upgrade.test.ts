import { describe, expect, test } from "vitest";
import v1Fixture from "@/storedPlan/versions/v1/fixture.json";
import v2Fixture from "@/storedPlan/versions/v2/fixture.json";
import { upgrade } from "@/storedPlan/versions/v2/upgrade";

describe("the upgrade to version 2", () => {
  test("turns version 1's fixture into exactly version 2's", () => {
    expect(upgrade.apply(v1Fixture)).toEqual(v2Fixture);
  });

  test("turns solving for the date into the earliest retirement date headline", () => {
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

  test("leaves a plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply({ schemaVersion: 1 })).toEqual({ schemaVersion: 1 });
  });
});
