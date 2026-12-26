import { describe, expect, test } from "vitest";
import v7Fixture from "@/storedPlan/versions/v7/fixture.json";
import v8Fixture from "@/storedPlan/versions/v8/fixture.json";
import { upgrade } from "@/storedPlan/versions/v8/upgrade";

describe("the upgrade to version 8", () => {
  test("turns version 7's fixture into exactly version 8's", () => {
    expect(upgrade.apply(v7Fixture)).toEqual(v8Fixture);
  });

  test.each([
    ["the time of the first unshared change", 2],
    ["no first unshared change", null],
  ])("moves %s into the last share", (_case, firstUnsharedChangeAt) => {
    const lastShare = { at: 1, plan: v7Fixture.plan };
    expect(
      upgrade.apply({ ...v7Fixture, lastShare, firstUnsharedChangeAt }),
    ).toHaveProperty("lastShare", { ...lastShare, firstUnsharedChangeAt });
  });

  test("removes the time from a stored plan whose plan was never shared", () => {
    const upgraded = upgrade.apply({
      ...v7Fixture,
      lastShare: null,
      firstUnsharedChangeAt: 2,
    });
    expect(upgraded).toHaveProperty("lastShare", null);
    expect(upgraded).not.toHaveProperty("firstUnsharedChangeAt");
  });

  test("leaves a stored plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
