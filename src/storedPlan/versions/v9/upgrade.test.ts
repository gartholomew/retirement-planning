import { describe, expect, test } from "vitest";
import v8Fixture from "@/storedPlan/versions/v8/fixture.json";
import v9Fixture from "@/storedPlan/versions/v9/fixture.json";
import { upgrade } from "@/storedPlan/versions/v9/upgrade";

describe("the upgrade to version 9", () => {
  test("turns version 8's fixture into exactly version 9's", () => {
    expect(upgrade.apply(v8Fixture)).toEqual(v9Fixture);
  });

  test.each([
    [
      "the first unshared change's time",
      { at: 1, plan: v8Fixture.plan, firstUnsharedChangeAt: 2 },
      2,
    ],
    [
      "the last share's time when there's no first unshared change",
      { at: 1, plan: v8Fixture.plan, firstUnsharedChangeAt: null },
      1,
    ],
    ["no time when the plan was never shared", null, null],
  ])("gives the latest change %s", (_case, lastShare, latestChangeAt) => {
    expect(upgrade.apply({ ...v8Fixture, lastShare })).toHaveProperty(
      "latestChangeAt",
      latestChangeAt,
    );
  });

  test("leaves a stored plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
