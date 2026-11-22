import { expect, test } from "vitest";
import { exampleScenario } from "@/engine";
import { examplePlan } from "@/plan/examplePlan";
import { planReducer } from "@/plan/planReducer";
import type { SavedScenario, StoredPlan } from "@/plan/storedPlanSchema";

const scenario = (id: string, name: string): SavedScenario => ({
  ...exampleScenario,
  id,
  name,
});
const withScenarios = (...scenarios: SavedScenario[]): StoredPlan => ({
  ...examplePlan,
  plan: { ...examplePlan.plan, scenarios },
});
const names = ({ plan }: StoredPlan) => plan.scenarios.map(({ name }) => name);

const first = scenario("a", "Retire at 65");
const second = scenario("b", "Scenario 2");
const third = scenario("c", "Part-time");
const plan = withScenarios(first, second, third);

test("a changed scenario is saved in its place, leaving the rest of the plan alone", () => {
  const changed = { ...second, retirementSpending: 72_000 };
  expect(
    planReducer(plan, { type: "scenarioChanged", scenario: changed }),
  ).toEqual(withScenarios(first, changed, third));
});

test('a new scenario goes last, named "Scenario N" for the first N from the count up that isn\'t taken', () => {
  const added = planReducer(plan, {
    type: "scenarioAdded",
    id: "d",
    scenario: exampleScenario,
  });
  expect(added.plan.scenarios.at(-1)).toEqual(scenario("d", "Scenario 4"));
  const taken = withScenarios(first, second, scenario("c", "Scenario 4"));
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

test("a rename is trimmed, and a blank name keeps the old one", () => {
  const rename = (name: string) =>
    names(planReducer(plan, { type: "scenarioRenamed", id: "b", name }));
  expect(rename("  Retire early ")).toEqual([
    "Retire at 65",
    "Retire early",
    "Part-time",
  ]);
  expect(rename("   ")).toEqual(names(plan));
});

test("a duplicate goes right after its original as its copy", () => {
  const duplicated = planReducer(plan, {
    type: "scenarioDuplicated",
    id: "b",
    copyId: "d",
  });
  expect(duplicated).toEqual(
    withScenarios(first, second, scenario("d", "Scenario 2 (copy)"), third),
  );
});

test("a deleted scenario goes, unless it's the only one", () => {
  expect(planReducer(plan, { type: "scenarioDeleted", id: "b" })).toEqual(
    withScenarios(first, third),
  );
  const onlyOne = withScenarios(first);
  expect(planReducer(onlyOne, { type: "scenarioDeleted", id: "a" })).toBe(
    onlyOne,
  );
});
