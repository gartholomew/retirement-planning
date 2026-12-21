import { describe, expect, test } from "vitest";
import v5Fixture from "@/storedPlan/versions/v5/fixture.json";
import v6Fixture from "@/storedPlan/versions/v6/fixture.json";
import { upgrade } from "@/storedPlan/versions/v6/upgrade";

describe("the upgrade to version 6", () => {
  test("turns version 5's fixture into exactly version 6's", () => {
    expect(upgrade.apply(v5Fixture)).toEqual(v6Fixture);
  });

  test("leaves a plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
