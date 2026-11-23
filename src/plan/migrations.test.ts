import { expect, test } from "vitest";
import { SCHEMA_VERSION, upgrades } from "@/plan/migrations";

test("every earlier version has exactly one upgrade, and the current one has none", () => {
  const earlierVersions = Array.from(
    { length: SCHEMA_VERSION - 1 },
    (_, i) => i + 1,
  );
  expect(upgrades.map(({ from }) => from).sort()).toEqual(earlierVersions);
});

const fromVersion = (version: number) => {
  const found = upgrades.find(({ from }) => from === version);
  if (!found) throw new Error(`No upgrade from version ${String(version)}`);
  return found.upgrade;
};

test("from version 1, solveFor becomes the headline, in the plan and in the plan last shared", () => {
  const v1Plan = (...solveFor: string[]) => ({
    scenarios: solveFor.map((value) => ({ id: value, solveFor: value })),
  });
  expect(
    fromVersion(1)({
      schemaVersion: 1,
      plan: v1Plan("spending", "date", "none"),
      lastShare: { at: 0, plan: v1Plan("date") },
    }),
  ).toEqual({
    schemaVersion: 2,
    plan: {
      scenarios: [
        { id: "spending", headline: "sustainableSpending" },
        { id: "date", headline: "earliestRetirementDate" },
        { id: "none", headline: null },
      ],
    },
    lastShare: {
      at: 0,
      plan: { scenarios: [{ id: "date", headline: "earliestRetirementDate" }] },
    },
  });
});

test("an upgrade leaves a plan it can't read for the current schema to refuse", () => {
  expect(fromVersion(1)({ schemaVersion: 1 })).toEqual({ schemaVersion: 1 });
});
