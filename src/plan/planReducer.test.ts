import { afterEach, describe, expect, test, vi } from "vitest";
import { exampleScenario } from "@/engine";
import {
  fcacExampleMortgage,
  withFacts,
} from "@/engine/exampleHousehold.helpers.test";
import {
  examplePlanWith,
  savedScenarioWith,
} from "@/plan/examplePlan.helpers.test";
import { planReducer, type PlanAction } from "@/plan/planReducer";
import type { StoredPlan } from "@/plan/storedPlanSchema";

const first = savedScenarioWith({ id: "a", name: "Retire at 65" });
const second = savedScenarioWith({ id: "b", name: "Scenario 2" });
const third = savedScenarioWith({ id: "c", name: "Part-time" });
const plan = examplePlanWith({ plan: { scenarios: [first, second, third] } });

const september = { year: 2026, month: 9 };
const october = { year: 2026, month: 10 };
const november = { year: 2026, month: 11 };

describe("an edited scenario", () => {
  test("is saved in its place, leaving the rest of the plan alone", () => {
    const edited = withFacts(second, {
      levers: { retirementSpending: 72_000 },
    });
    expect(
      planReducer(plan, { type: "scenarioEdited", scenario: edited }),
    ).toEqual(examplePlanWith({ plan: { scenarios: [first, edited, third] } }));
  });
});

describe("a new scenario", () => {
  const adding: PlanAction = {
    type: "scenarioAdded",
    id: "d",
    scenario: exampleScenario,
  };

  test('goes last, named "Scenario N" when it\'s the Nth', () => {
    expect(planReducer(plan, adding).plan.scenarios.at(-1)).toEqual({
      ...exampleScenario,
      id: "d",
      name: "Scenario 4",
    });
  });

  test("counts up past a taken name to the first free one", () => {
    const taken = examplePlanWith({
      plan: {
        scenarios: [
          first,
          second,
          savedScenarioWith({ id: "c", name: "Scenario 4" }),
        ],
      },
    });
    expect(names(planReducer(taken, adding))).toEqual([
      "Retire at 65",
      "Scenario 2",
      "Scenario 4",
      "Scenario 5",
    ]);
  });
});

describe("a rename", () => {
  const namesAfterRenaming = (name: string) =>
    names(planReducer(plan, { type: "scenarioRenamed", id: "b", name }));

  test("is trimmed", () => {
    expect(namesAfterRenaming("  Retire early ")).toEqual([
      "Retire at 65",
      "Retire early",
      "Part-time",
    ]);
  });

  test("to a blank name keeps the old one", () => {
    expect(namesAfterRenaming("   ")).toEqual(names(plan));
  });
});

describe("a duplicate", () => {
  test("goes right after its original as its copy", () => {
    const duplicated = planReducer(plan, {
      type: "scenarioDuplicated",
      id: "b",
      copyId: "d",
    });
    const copy = { ...second, id: "d", name: "Scenario 2 (copy)" };
    expect(duplicated).toEqual(
      examplePlanWith({ plan: { scenarios: [first, second, copy, third] } }),
    );
  });
});

describe("deleting a scenario", () => {
  test("removes it from the plan", () => {
    expect(planReducer(plan, { type: "scenarioDeleted", id: "b" })).toEqual(
      examplePlanWith({ plan: { scenarios: [first, third] } }),
    );
  });

  test("leaves the only scenario in place", () => {
    const onlyOne = examplePlanWith({ plan: { scenarios: [first] } });
    expect(planReducer(onlyOne, { type: "scenarioDeleted", id: "a" })).toBe(
      onlyOne,
    );
  });
});

describe("a household action", () => {
  test("updates the balances last updated and the balance date in the same save", () => {
    // The mortgage balance's October is the latest of the balances last updated.
    const before = examplePlanWith({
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
    // Removing the mortgage leaves the people's September as the balance date, not the clock's November.
    const after = planReducer(before, {
      type: "householdEdited",
      householdProfile: withFacts(before.plan.householdProfile, {
        mortgage: null,
      }),
      clockMonth: november,
    });
    expect(after.balancesLastUpdated).toEqual({
      people: { first: september, second: september },
      mortgage: null,
    });
    expect(after.plan.householdProfile.balanceDate).toEqual(september);
  });
});

describe("a household change that leaves saved scenarios outside their scenario limits", () => {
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
  const twoScenarios = examplePlanWith({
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
  const januaryUpdate: PlanAction = {
    type: "balancesUpdated",
    householdProfile: twoScenarios.plan.householdProfile,
    clockMonth: { year: 2027, month: 1 },
  };

  test("brings each scenario back inside its limits, in the same transition", () => {
    expect(planReducer(twoScenarios, januaryUpdate).plan.scenarios).toEqual([
      withFacts(retiringIn2027, {
        levers: { people: { first: { plannedRetirementYear: 2028 } } },
      }),
      retiringIn2030,
    ]);
  });
});

describe("an action the stored plan would refuse", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The scenario limits cap retirement spending at $150,000. The plan's first scenario already has id "a". A name
  // needs a letter, and a balance can't be below zero.
  test.each<[string, PlanAction, (string | number)[]]>([
    [
      "an edited household's name",
      {
        type: "householdEdited",
        householdProfile: withFacts(plan.plan.householdProfile, {
          people: { first: { name: " " } },
        }),
        clockMonth: november,
      },
      ["plan", "householdProfile", "people", "first", "name"],
    ],
    [
      "an updated balance",
      {
        type: "balancesUpdated",
        householdProfile: withFacts(plan.plan.householdProfile, {
          people: { first: { tfsa: { balance: -1 } } },
        }),
        clockMonth: november,
      },
      ["plan", "householdProfile", "people", "first", "tfsa", "balance"],
    ],
    [
      "an edited scenario's spending",
      {
        type: "scenarioEdited",
        scenario: withFacts(second, {
          levers: { retirementSpending: 150_001 },
        }),
      },
      ["plan", "scenarios", 1, "levers", "retirementSpending"],
    ],
    [
      "a new scenario's spending",
      {
        type: "scenarioAdded",
        id: "d",
        scenario: withFacts(exampleScenario, {
          levers: { retirementSpending: 150_001 },
        }),
      },
      ["plan", "scenarios", 3, "levers", "retirementSpending"],
    ],
    [
      "a new scenario's id",
      { type: "scenarioAdded", id: "a", scenario: exampleScenario },
      ["plan", "scenarios", 3, "id"],
    ],
    [
      "a copy's id",
      { type: "scenarioDuplicated", id: "b", copyId: "a" },
      ["plan", "scenarios", 2, "id"],
    ],
  ])(
    "leaves the plan as it was, and logs the refusal of %s",
    (_, action, refusedPath) => {
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => undefined);
      expect(planReducer(plan, action)).toBe(plan);
      expect(consoleError).toHaveBeenCalledExactlyOnceWith(
        `planReducer ignored a ${action.type} the stored plan refuses:`,
        [expect.objectContaining({ path: refusedPath })],
      );
    },
  );
});

const names = ({ plan }: StoredPlan) => plan.scenarios.map(({ name }) => name);
