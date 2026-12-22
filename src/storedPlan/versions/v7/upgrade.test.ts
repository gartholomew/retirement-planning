import { describe, expect, test } from "vitest";
import v6Fixture from "@/storedPlan/versions/v6/fixture.json";
import v7Fixture from "@/storedPlan/versions/v7/fixture.json";
import { upgrade } from "@/storedPlan/versions/v7/upgrade";

describe("the upgrade to version 7", () => {
  // Version 6's fixture has a scenario added since its last share.
  test("turns version 6's fixture into exactly version 7's", () => {
    expect(upgrade.apply(v6Fixture)).toEqual(v7Fixture);
  });

  test.each([
    ["was never shared", null],
    ["hasn't changed since its last share", { at: 1, plan: v6Fixture.plan }],
  ])("gives no first unshared change to a plan that %s", (_case, lastShare) => {
    expect(upgrade.apply({ ...v6Fixture, lastShare })).toHaveProperty(
      "firstUnsharedChangeAt",
      null,
    );
  });

  test("leaves a plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
