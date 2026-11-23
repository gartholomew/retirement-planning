import { expect, test } from "vitest";
import { SCHEMA_VERSION, upgrades } from "@/plan/migrations";

test("every earlier version has exactly one upgrade, and the current one has none", () => {
  const earlierVersions = Array.from(
    { length: SCHEMA_VERSION - 1 },
    (_, i) => i + 1,
  );
  expect(upgrades.map(({ from }) => from).sort()).toEqual(earlierVersions);
});
