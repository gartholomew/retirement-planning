import { describe, expect, test } from "vitest";
import v9Fixture from "@/storedPlan/versions/v9/fixture.json";
import v10Fixture from "@/storedPlan/versions/v10/fixture.json";
import { upgrade } from "@/storedPlan/versions/v10/upgrade";

describe("the upgrade to version 10", () => {
  test("turns version 9's fixture into exactly version 10's", () => {
    expect(upgrade.apply(v9Fixture)).toEqual(v10Fixture);
  });

  test.each([
    [
      "the first unshared change's time",
      { at: 1, plan: v9Fixture.plan, firstUnsharedChangeAt: 2 },
      2,
    ],
    [
      "the last share's time when there's no first unshared change",
      { at: 1, plan: v9Fixture.plan, firstUnsharedChangeAt: null },
      1,
    ],
    ["no time when the plan was never shared", null, null],
  ])("gives the latest change %s", (_case, lastShare, latestChangeAt) => {
    expect(upgrade.apply({ ...v9Fixture, lastShare })).toHaveProperty(
      "latestChangeAt",
      latestChangeAt,
    );
  });

  test("leaves a stored plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
