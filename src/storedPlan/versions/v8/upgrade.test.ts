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

  test("removes the time from a plan that was never shared", () => {
    const { firstUnsharedChangeAt, ...otherFields } = v7Fixture;
    expect(
      upgrade.apply({ ...otherFields, firstUnsharedChangeAt, lastShare: null }),
    ).toEqual({ ...otherFields, schemaVersion: 8, lastShare: null });
  });

  test("leaves a plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
