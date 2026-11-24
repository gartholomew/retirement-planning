import { afterEach, describe, expect, test, vi } from "vitest";
import { exampleScenario } from "@/engine";
import { exampleScenarioWith } from "@/engine/exampleHousehold.helpers.test";
import {
  examplePlanWith,
  savedScenarioWith,
} from "@/plan/examplePlan.helpers.test";
import { planReducer, type PlanAction } from "@/plan/planReducer";
import type { StoredPlan } from "@/plan/storedPlanSchema";

const names = ({ plan }: StoredPlan) => plan.scenarios.map(({ name }) => name);

const first = savedScenarioWith({ id: "a", name: "Retire at 65" });
const second = savedScenarioWith({ id: "b", name: "Scenario 2" });
const third = savedScenarioWith({ id: "c", name: "Part-time" });
const plan = examplePlanWith({ plan: { scenarios: [first, second, third] } });

describe("a changed scenario", () => {
  test("is saved in its place, leaving the rest of the plan alone", () => {
    const changed = { ...second, retirementSpending: 72_000 };
    expect(
      planReducer(plan, { type: "scenarioChanged", scenario: changed }),
    ).toEqual(
      examplePlanWith({ plan: { scenarios: [first, changed, third] } }),
    );
  });
});

describe("a new scenario", () => {
  test('goes last, named "Scenario N" when it\'s the Nth', () => {
    const added = planReducer(plan, {
      type: "scenarioAdded",
      id: "d",
      scenario: exampleScenario,
    });
    expect(added.plan.scenarios.at(-1)).toEqual({
      ...exampleScenario,
      id: "d",
      name: "Scenario 4",
    });
  });

  test("whose name is taken counts up to the first name that isn't", () => {
    const taken = examplePlanWith({
      plan: {
        scenarios: [
          first,
          second,
          savedScenarioWith({ id: "c", name: "Scenario 4" }),
        ],
      },
    });
    expect(
      names(
        planReducer(taken, {
          type: "scenarioAdded",
          id: "d",
          scenario: exampleScenario,
        }),
      ),
    ).toEqual(["Retire at 65", "Scenario 2", "Scenario 4", "Scenario 5"]);
  });
});

describe("a rename", () => {
  const rename = (name: string) =>
    names(planReducer(plan, { type: "scenarioRenamed", id: "b", name }));

  test("is trimmed", () => {
    expect(rename("  Retire early ")).toEqual([
      "Retire at 65",
      "Retire early",
      "Part-time",
    ]);
  });

  test("to a blank name keeps the old one", () => {
    expect(rename("   ")).toEqual(names(plan));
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

describe("a scenario action the stored plan would refuse", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The scenario limits cap retirement spending at $150,000. The plan's first scenario already has id "a".
  test.each<[string, PlanAction, (string | number)[]]>([
    [
      "a changed scenario's spending",
      {
        type: "scenarioChanged",
        scenario: { ...second, retirementSpending: 150_001 },
      },
      ["plan", "scenarios", 1, "retirementSpending"],
    ],
    [
      "a new scenario's spending",
      {
        type: "scenarioAdded",
        id: "d",
        scenario: exampleScenarioWith({ retirementSpending: 150_001 }),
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
