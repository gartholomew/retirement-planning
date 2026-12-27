import { describe, expect, test } from "vitest";
import v8Fixture from "@/storedPlan/versions/v8/fixture.json";
import v9Fixture from "@/storedPlan/versions/v9/fixture.json";
import { upgrade } from "@/storedPlan/versions/v9/upgrade";

describe("the upgrade to version 9", () => {
  test("turns version 8's fixture into exactly version 9's", () => {
    expect(upgrade.apply(v8Fixture)).toEqual(v9Fixture);
  });

  test("upgrades a stored plan whose plan was never shared", () => {
    expect(upgrade.apply({ ...v8Fixture, lastShare: null })).toEqual({
      ...v9Fixture,
      lastShare: null,
    });
  });

  test("leaves a stored plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
