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
import { inMemoryStoreOf } from "@/storedPlan/storedPlanStore";

const july = { year: 2026, month: 7 };
const september = { year: 2026, month: 9 };
const october = { year: 2026, month: 10 };
const november = { year: 2026, month: 11 };

describe("a household action", () => {
  test.each([
    ["partner A's", { partnerA: september, partnerB: july }],
    ["partner B's", { partnerA: july, partnerB: september }],
  ])(
    "sets the balance date to the latest of the balances last updated, such as %s, not the clock's month",
    (_, people) => {
      // The mortgage balance's October is the latest of the balances last updated.
      const before = exampleStoredPlanWith({
        plan: {
          householdProfile: {
            mortgage: fcacExampleMortgage,
            balanceDate: october,
          },
        },
        balancesLastUpdated: {
          people,
          mortgage: october,
        },
      });
      const store = inMemoryStoreOf(before);
      // Removing the mortgage leaves one person's September as the latest, before the clock's November.
      store.changeStoredPlan({
        type: "householdEdited",
        householdProfile: withFacts(before.plan.householdProfile, {
          mortgage: null,
        }),
        clockMonth: november,
      });
      expect(store.storedPlanState).toHaveProperty(
        "storedPlan.plan.householdProfile.balanceDate",
        september,
      );
    },
  );
});

describe("a household action that leaves saved scenarios outside their scenario limits", () => {
  // Balances updated in September 2026 make 2027 the lowest retirement date the scenario limits allow.
  // Balances updated in January 2027 make 2028 the lowest retirement date the scenario limits allow.
  // Born in 1985, partner A turns 70 in 2055.
  // Born in 1987, partner B turns 70 in 2057, after retiring in 2052.
  // The example scenario's other values are inside the limits in 2027 too.
  const retiringIn2027 = savedScenarioWith({
    id: "a",
    name: "Retire in 2027",
    levers: {
      people: {
        partnerA: { plannedRetirementYear: 2027 },
        partnerB: { plannedRetirementYear: 2052 },
      },
    },
  });
  const retiringIn2027InsideLimits = withFacts(retiringIn2027, {
    levers: { people: { partnerA: { plannedRetirementYear: 2028 } } },
  });
  const retiringIn2030 = savedScenarioWith({
    id: "b",
    name: "Retire in 2030",
    levers: {
      people: {
        partnerA: { plannedRetirementYear: 2030 },
        partnerB: { plannedRetirementYear: 2052 },
      },
    },
  });
  const twoScenarios = exampleStoredPlanWith({
    plan: {
      householdProfile: {
        people: {
          partnerA: { isRetired: false, born: { year: 1985, month: 3 } },
          partnerB: { isRetired: false, born: { year: 1987, month: 8 } },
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
    const store = inMemoryStoreOf(twoScenarios);
    store.changeStoredPlan(januaryUpdate);
    expect(store.storedPlanState).toHaveProperty("storedPlan.plan.scenarios", [
      retiringIn2027InsideLimits,
      retiringIn2030,
    ]);
  });

  // TODO(https://github.com/gartholomew/retirement-planning/issues/88): shortcut: reads the list from `applyHouseholdAction`, which only the stored plan module can import; read it through the function the screen calls to show it.
  test("lists only the scenarios it changes, each with its knock-on changes", () => {
    expect(
      applyHouseholdAction(twoScenarios, januaryUpdate).changedScenarios,
    ).toEqual([
      {
        ...retiringIn2027InsideLimits,
        knockOnChanges: [
          {
            path: ["levers", "people", "partnerA", "plannedRetirementYear"],
            from: 2027,
            to: 2028,
          },
        ],
      },
    ]);
  });
});
