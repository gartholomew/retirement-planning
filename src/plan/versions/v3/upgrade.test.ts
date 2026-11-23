import { expect, test } from "vitest";
import v2Fixture from "@/plan/versions/v2/fixture.json";
import v3Fixture from "@/plan/versions/v3/fixture.json";
import { upgrade } from "@/plan/versions/v3/upgrade";

test("version 2's fixture upgrades to exactly version 3's", () => {
  expect(upgrade.apply(v2Fixture)).toEqual(v3Fixture);
});

test("a plan it can't read is left for the current schema to refuse", () => {
  expect(upgrade.apply(null)).toBeNull();
});
