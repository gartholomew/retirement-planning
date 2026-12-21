import { describe, expect, test } from "vitest";
import {
  fcacExampleMortgage,
  withFacts,
} from "@/engine/exampleHousehold.helpers.test";
import {
  exampleStoredPlanWith,
  savedScenarioWith,
} from "@/storedPlan/exampleStoredPlan.helpers.test";
import {
  applyHouseholdAction,
  type HouseholdAction,
} from "@/storedPlan/householdAction";

const september = { year: 2026, month: 9 };
const october = { year: 2026, month: 10 };
const november = { year: 2026, month: 11 };

describe("a household action", () => {
  test("sets the balance date to the latest of the balances last updated, not the clock's month", () => {
    // The mortgage balance's October is the latest of the balances last updated.
    const before = exampleStoredPlanWith({
      plan: {
        householdProfile: {
          mortgage: fcacExampleMortgage,
          balanceDate: october,
        },
      },
      balancesLastUpdated: {
        people: { first: september, second: september },
        mortgage: october,
      },
    });
    // Removing the mortgage leaves the people's September as the latest, before the clock's November.
    const { storedPlan } = applyHouseholdAction(before, {
      type: "householdEdited",
      householdProfile: withFacts(before.plan.householdProfile, {
        mortgage: null,
      }),
      clockMonth: november,
    });
    expect(storedPlan.plan.householdProfile.balanceDate).toEqual(september);
  });
});

describe("a household action that leaves saved scenarios outside their scenario limits", () => {
  // Balances updated in September 2026 make 2027 the lowest retirement date the scenario limits allow.
  // Balances updated in January 2027 make 2028 the lowest retirement date the scenario limits allow.
  // Born in 1985, the first turns 70 in 2055.
  // Born in 1987, the second turns 70 in 2057, after retiring in 2052.
  // The example scenario's other values are inside the limits in 2027 too.
  const retiringIn2027 = savedScenarioWith({
    id: "a",
    name: "Retire in 2027",
    levers: {
      people: {
        first: { plannedRetirementYear: 2027 },
        second: { plannedRetirementYear: 2052 },
      },
    },
  });
  const retiringIn2027InsideLimits = withFacts(retiringIn2027, {
    levers: { people: { first: { plannedRetirementYear: 2028 } } },
  });
  const retiringIn2030 = savedScenarioWith({
    id: "b",
    name: "Retire in 2030",
    levers: {
      people: {
        first: { plannedRetirementYear: 2030 },
        second: { plannedRetirementYear: 2052 },
      },
    },
  });
  const twoScenarios = exampleStoredPlanWith({
    plan: {
      householdProfile: {
        people: {
          first: { retired: false, born: { year: 1985, month: 3 } },
          second: { retired: false, born: { year: 1987, month: 8 } },
        },
        balanceDate: september,
      },
      scenarios: [retiringIn2027, retiringIn2030],
    },
  });
  const januaryUpdate: HouseholdAction = {
    type: "balancesUpdated",
    householdProfile: twoScenarios.plan.householdProfile,
    clockMonth: { year: 2027, month: 1 },
  };

  test("brings each scenario back inside its limits", () => {
    expect(
      applyHouseholdAction(twoScenarios, januaryUpdate).storedPlan.plan
        .scenarios,
    ).toEqual([retiringIn2027InsideLimits, retiringIn2030]);
  });

  test("lists only the scenarios it changes, each with its knock-on changes", () => {
    expect(
      applyHouseholdAction(twoScenarios, januaryUpdate).changedScenarios,
    ).toEqual([
      {
        ...retiringIn2027InsideLimits,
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
