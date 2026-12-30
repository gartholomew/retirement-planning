import { describe, expect, test } from "vitest";
import v12Fixture from "@/storedPlan/versions/v12/fixture.json";
import v13Fixture from "@/storedPlan/versions/v13/fixture.json";
import { upgrade } from "@/storedPlan/versions/v13/upgrade";

describe("the upgrade to version 13", () => {
  test("turns version 12's fixture into exactly version 13's", () => {
    expect(upgrade.apply(v12Fixture)).toEqual(v13Fixture);
  });

  test("upgrades a stored plan whose plan was never shared", () => {
    expect(upgrade.apply({ ...v12Fixture, lastShare: null })).toEqual({
      ...v13Fixture,
      lastShare: null,
    });
  });

  test("leaves a stored plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
