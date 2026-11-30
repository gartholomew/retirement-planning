import { afterEach, describe, expect, test, vi } from "vitest";
import {
  exampleScenario,
  type HouseholdProfile,
  type Person,
  type YearMonth,
} from "@/engine";
import {
  fcacExampleMortgage,
  withFacts,
  type DeepPartial,
} from "@/engine/exampleHousehold.helpers.test";
import {
  examplePlanWith,
  savedScenarioWith,
} from "@/plan/examplePlan.helpers.test";
import {
  scenarioKnockOnChanges,
  type HouseholdAction,
} from "@/plan/householdChange";
import { planReducer, type PlanAction } from "@/plan/planReducer";
import type { StoredPlan } from "@/plan/storedPlanSchema";

const first = savedScenarioWith({ id: "a", name: "Retire at 65" });
const second = savedScenarioWith({ id: "b", name: "Scenario 2" });
const third = savedScenarioWith({ id: "c", name: "Part-time" });
const plan = examplePlanWith({ plan: { scenarios: [first, second, third] } });

const july = { year: 2026, month: 7 };
const august = { year: 2026, month: 8 };
const september = { year: 2026, month: 9 };
const october = { year: 2026, month: 10 };
const november = { year: 2026, month: 11 };

// Every balance, room left and book value above zero, so setting one to 0 changes it.
const accountsAboveZero = {
  rrsp: { balance: 100_000, roomLeft: 10_000 },
  tfsa: { balance: 50_000, roomLeft: 5_000 },
  nonRegistered: { balance: 20_000, bookValue: 15_000 },
};
// The first person's balances and the mortgage balance were updated in September, the second's in July.
const before = examplePlanWith({
  plan: {
    householdProfile: {
      people: { first: accountsAboveZero, second: accountsAboveZero },
      mortgage: fcacExampleMortgage,
      balanceDate: september,
    },
  },
  balancesLastUpdated: {
    people: { first: september, second: july },
    mortgage: september,
  },
});

const householdEdit = (
  householdProfile: HouseholdProfile,
  clockMonth: YearMonth,
): PlanAction => ({ type: "householdEdited", householdProfile, clockMonth });

describe("an edited scenario", () => {
  test("is saved in its place, leaving the rest of the plan alone", () => {
    const edited = { ...second, retirementSpending: 72_000 };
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

describe("a household edit", () => {
  test("marks as updated only the people whose balances it changes", () => {
    const edited = withFacts(before.plan.householdProfile, {
      people: { second: { tfsa: { balance: 70_000 } } },
    });
    expect(planReducer(before, householdEdit(edited, november))).toEqual(
      withFacts(before, {
        plan: { householdProfile: { ...edited, balanceDate: november } },
        balancesLastUpdated: { people: { second: november } },
      }),
    );
  });

  test.each<[string, DeepPartial<Person>]>([
    ["RRSP balance", { rrsp: { balance: 0 } }],
    ["RRSP room left", { rrsp: { roomLeft: 0 } }],
    ["TFSA balance", { tfsa: { balance: 0 } }],
    ["TFSA room left", { tfsa: { roomLeft: 0 } }],
    ["non-registered balance", { nonRegistered: { balance: 0 } }],
    ["book value", { nonRegistered: { bookValue: 0 } }],
  ])("counts a change to the %s as a change to balances", (_, first) => {
    const edited = withFacts(before.plan.householdProfile, {
      people: { first },
    });
    expect(
      planReducer(before, householdEdit(edited, november)).balancesLastUpdated
        .people,
    ).toEqual({ first: november, second: july });
  });

  test("that changes no balance leaves the balances last updated and the balance date", () => {
    const edited = withFacts(before.plan.householdProfile, {
      spendingWhileWorking: 70_000,
    });
    const after = planReducer(before, householdEdit(edited, november));
    expect(after.balancesLastUpdated).toEqual(before.balancesLastUpdated);
    expect(after.plan.householdProfile.balanceDate).toEqual(september);
  });

  test("marks the mortgage balance as updated when it changes", () => {
    const edited = withFacts(before.plan.householdProfile, {
      mortgage: { balance: 290_000 },
    });
    expect(
      planReducer(before, householdEdit(edited, november)).balancesLastUpdated,
    ).toEqual({
      people: { first: september, second: july },
      mortgage: november,
    });
  });

  test("marks an added mortgage's balance as updated in the clock's month", () => {
    const withoutMortgage = withFacts(before, {
      plan: { householdProfile: { mortgage: null } },
      balancesLastUpdated: { mortgage: null },
    });
    const edited = withFacts(withoutMortgage.plan.householdProfile, {
      mortgage: fcacExampleMortgage,
    });
    expect(
      planReducer(withoutMortgage, householdEdit(edited, november))
        .balancesLastUpdated.mortgage,
    ).toEqual(november);
  });

  test("clears the month a removed mortgage's balance was last updated", () => {
    const edited = withFacts(before.plan.householdProfile, { mortgage: null });
    expect(
      planReducer(before, householdEdit(edited, november)).balancesLastUpdated
        .mortgage,
    ).toBeNull();
  });

  test("moves the balance date back when it clears the latest of the balances last updated", () => {
    const mortgageLatest = withFacts(before, {
      plan: { householdProfile: { balanceDate: october } },
      balancesLastUpdated: { mortgage: october },
    });
    const edited = withFacts(mortgageLatest.plan.householdProfile, {
      mortgage: null,
    });
    expect(
      planReducer(mortgageLatest, householdEdit(edited, november)).plan
        .householdProfile.balanceDate,
    ).toEqual(september);
  });

  test("keeps the balance date when the clock has gone back", () => {
    const edited = withFacts(before.plan.householdProfile, {
      people: { second: { tfsa: { balance: 70_000 } } },
    });
    const after = planReducer(before, householdEdit(edited, august));
    expect(after.balancesLastUpdated.people).toEqual({
      first: september,
      second: august,
    });
    expect(after.plan.householdProfile.balanceDate).toEqual(september);
  });
});

describe("a balance update", () => {
  test("marks every balance as updated in the clock's month, changed or not", () => {
    const after = planReducer(before, {
      type: "balancesUpdated",
      householdProfile: before.plan.householdProfile,
      clockMonth: november,
    });
    expect(after.balancesLastUpdated).toEqual({
      people: { first: november, second: november },
      mortgage: november,
    });
    expect(after.plan.householdProfile.balanceDate).toEqual(november);
  });
});

describe("a household change that leaves saved scenarios outside their scenario limits", () => {
  // Balances updated in September 2026 make 2027 the first retirement date allowed.
  // A January 2027 update makes it 2028.
  // Born in 1985, the first turns 70 in 2055.
  // Born in 1987, the second turns 70 in 2057, after retiring in 2052.
  // The example scenario's other values are inside the limits in 2027 too.
  const retiringIn2027 = savedScenarioWith({
    id: "a",
    name: "Retire in 2027",
    people: {
      first: { plannedRetirementYear: 2027 },
      second: { plannedRetirementYear: 2052 },
    },
  });
  const retiringIn2030 = savedScenarioWith({
    id: "b",
    name: "Retire in 2030",
    people: {
      first: { plannedRetirementYear: 2030 },
      second: { plannedRetirementYear: 2052 },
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
  const januaryUpdate: HouseholdAction = {
    type: "balancesUpdated",
    householdProfile: twoScenarios.plan.householdProfile,
    clockMonth: { year: 2027, month: 1 },
  };

  test("brings each back inside in the same transition", () => {
    expect(planReducer(twoScenarios, januaryUpdate).plan.scenarios).toEqual([
      withFacts(retiringIn2027, {
        people: { first: { plannedRetirementYear: 2028 } },
      }),
      retiringIn2030,
    ]);
  });

  test("lists the knock-on changes of only the scenarios it changes", () => {
    expect(scenarioKnockOnChanges(twoScenarios, januaryUpdate)).toEqual([
      {
        id: "a",
        name: "Retire in 2027",
        knockOnChanges: [
          {
            path: ["people", "first", "plannedRetirementYear"],
            from: 2027,
            to: 2028,
          },
        ],
      },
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
        scenario: { ...second, retirementSpending: 150_001 },
      },
      ["plan", "scenarios", 1, "retirementSpending"],
    ],
    [
      "a new scenario's spending",
      {
        type: "scenarioAdded",
        id: "d",
        scenario: { ...exampleScenario, retirementSpending: 150_001 },
      },
      ["plan", "scenarios", 3, "retirementSpending"],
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
