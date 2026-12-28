import { describe, expect, test } from "vitest";
import v10Fixture from "@/storedPlan/versions/v10/fixture.json";
import v11Fixture from "@/storedPlan/versions/v11/fixture.json";
import { upgrade } from "@/storedPlan/versions/v11/upgrade";

describe("the upgrade to version 11", () => {
  test("turns version 10's fixture into exactly version 11's", () => {
    expect(upgrade.apply(v10Fixture)).toEqual(v11Fixture);
  });

  test("upgrades a stored plan whose plan was never shared", () => {
    expect(upgrade.apply({ ...v10Fixture, lastShare: null })).toEqual({
      ...v11Fixture,
      lastShare: null,
    });
  });

  test("leaves a stored plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
