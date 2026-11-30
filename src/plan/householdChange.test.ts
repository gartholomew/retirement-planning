import { describe, expect, test } from "vitest";
import {
  examplePlanWith,
  savedScenarioWith,
} from "@/plan/examplePlan.helpers.test";
import { knockOnChangesOf, type HouseholdAction } from "@/plan/householdChange";

describe("the knock-on changes of a household action", () => {
  // Balances updated in September 2026 make 2027 the lowest retirement date the scenario limits allow.
  // Balances updated in January 2027 make 2028 the lowest retirement date the scenario limits allow.
  // Born in 1985, the first turns 70 in 2055.
  // Born in 1987, the second turns 70 in 2057, after retiring in 2052.
  // The example scenario's other values are inside the limits in 2027 too.
  const twoScenarios = examplePlanWith({
    plan: {
      householdProfile: {
        people: {
          first: { retired: false, born: { year: 1985, month: 3 } },
          second: { retired: false, born: { year: 1987, month: 8 } },
        },
        balanceDate: { year: 2026, month: 9 },
      },
      scenarios: [
        savedScenarioWith({
          id: "a",
          name: "Retire in 2027",
          levers: {
            people: {
              first: { plannedRetirementYear: 2027 },
              second: { plannedRetirementYear: 2052 },
            },
          },
        }),
        savedScenarioWith({
          id: "b",
          name: "Retire in 2030",
          levers: {
            people: {
              first: { plannedRetirementYear: 2030 },
              second: { plannedRetirementYear: 2052 },
            },
          },
        }),
      ],
    },
  });
  const januaryUpdate: HouseholdAction = {
    type: "balancesUpdated",
    householdProfile: twoScenarios.plan.householdProfile,
    clockMonth: { year: 2027, month: 1 },
  };

  test("are listed only for the saved scenarios it changes", () => {
    expect(knockOnChangesOf(januaryUpdate, twoScenarios)).toEqual([
      {
        id: "a",
        name: "Retire in 2027",
        knockOnChanges: [
          {
            path: ["levers", "people", "first", "plannedRetirementYear"],
            from: 2027,
            to: 2028,
          },
        ],
      },
    ]);
  });
});
