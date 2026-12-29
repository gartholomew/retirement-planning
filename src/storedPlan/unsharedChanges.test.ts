import { describe, expect, test } from "vitest";
import {
  exampleStoredPlanWith,
  savedScenarioWith,
} from "@/storedPlan/exampleStoredPlan.helpers.test";
import { sharingStatusOf } from "@/storedPlan/sharingStatus";
import type { SavedScenario } from "@/storedPlan/storedPlanSchema";

const firstScenario = savedScenarioWith({
  id: "a",
  name: "Retire at 65",
  levers: {
    retirementSpending: 60_000,
    people: { partnerA: { cppStartAge: 65 } },
  },
});
const secondScenario = savedScenarioWith({ id: "b", name: "Spend more" });
const { plan: sharedPlan } = exampleStoredPlanWith({
  plan: {
    householdProfile: {
      spendingWhileWorking: 64_000,
      people: { partnerA: { pay: 90_000 }, partnerB: { pay: 46_000 } },
    },
    scenarios: [firstScenario, secondScenario],
  },
});
const lastShare = {
  at: Date.UTC(2026, 11, 1),
  plan: sharedPlan,
  firstUnsharedChangeAt: null,
};
const now = Date.UTC(2026, 11, 2);

describe("the unshared changes", () => {
  test("count the household once, however much of it differs", () => {
    const storedPlan = exampleStoredPlanWith({
      plan: {
        householdProfile: {
          spendingWhileWorking: 65_000,
          people: { partnerA: { pay: 91_000 }, partnerB: { pay: 47_000 } },
        },
        scenarios: [firstScenario, secondScenario],
      },
      lastShare,
    });
    expect(sharingStatusOf(storedPlan, now)).toHaveProperty(
      "unsharedChanges.changes",
      [{ kind: "household" }],
    );
  });

  test.each<[string, SavedScenario[], string]>([
    [
      "added",
      [
        firstScenario,
        secondScenario,
        savedScenarioWith({ id: "c", name: "Part-time" }),
      ],
      "Part-time",
    ],
    [
      "with two levers changed",
      [
        savedScenarioWith({
          id: "a",
          name: "Retire at 65",
          levers: {
            retirementSpending: 61_000,
            people: { partnerA: { cppStartAge: 70 } },
          },
        }),
        secondScenario,
      ],
      "Retire at 65",
    ],
    [
      "renamed, under its new name",
      [firstScenario, { ...secondScenario, name: "Travel more" }],
      "Travel more",
    ],
    [
      "deleted, under the name it was shared with",
      [firstScenario],
      "Spend more",
    ],
  ])("count a scenario once: %s", (_case, scenarios, name) => {
    const storedPlan = exampleStoredPlanWith({
      plan: { householdProfile: sharedPlan.householdProfile, scenarios },
      lastShare,
    });
    expect(sharingStatusOf(storedPlan, now)).toHaveProperty(
      "unsharedChanges.changes",
      [{ kind: "scenario", name }],
    );
  });

  test("count the household and each scenario apart", () => {
    const storedPlan = exampleStoredPlanWith({
      plan: {
        householdProfile: { spendingWhileWorking: 65_000 },
        scenarios: [firstScenario, { ...secondScenario, name: "Travel more" }],
      },
      lastShare,
    });
    expect(sharingStatusOf(storedPlan, now)).toHaveProperty(
      "unsharedChanges.changes",
      [{ kind: "household" }, { kind: "scenario", name: "Travel more" }],
    );
  });

  test("count nothing for the plan as last shared, though its fields are in another order", () => {
    const { levers, ...otherFields } = firstScenario;
    const storedPlan = exampleStoredPlanWith({
      plan: {
        householdProfile: sharedPlan.householdProfile,
        scenarios: [{ levers, ...otherFields }, secondScenario],
      },
      lastShare,
    });
    expect(sharingStatusOf(storedPlan, now)).toHaveProperty(
      "unsharedChanges",
      null,
    );
  });

  test("count nothing before the first share", () => {
    expect(
      sharingStatusOf(exampleStoredPlanWith({ lastShare: null }), now),
    ).toHaveProperty("unsharedChanges", null);
  });
});
