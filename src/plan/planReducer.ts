import type { Scenario } from "@/engine";
import { householdChanged, type HouseholdAction } from "@/plan/householdChange";
import {
  storedPlanSchema,
  type SavedScenario,
  type StoredPlan,
} from "@/plan/storedPlanSchema";

// New ids and the clock's month come in the action, so the same action on the same plan always gives the same result.
export type PlanAction =
  | HouseholdAction
  | { type: "scenarioChanged"; scenario: SavedScenario }
  | { type: "scenarioAdded"; id: string; scenario: Scenario }
  | { type: "scenarioRenamed"; id: string; name: string }
  | { type: "scenarioDuplicated"; id: string; copyId: string }
  | { type: "scenarioDeleted"; id: string };

/** The reducer behind the UI's one `useReducer`, which holds the plan as it's stored. It ignores an action that would leave the plan refused, so the next load always opens it. */
export function planReducer(state: StoredPlan, action: PlanAction): StoredPlan {
  const next = nextState(state, action);
  const result = storedPlanSchema.safeParse(next);
  if (result.success) return next;
  // A caller checks a change before dispatching it. A refused action means a caller skipped that check.
  console.error(
    `planReducer ignored a ${action.type} the stored plan refuses:`,
    result.error.issues,
  );
  return state;
}

function nextState(state: StoredPlan, action: PlanAction): StoredPlan {
  const { scenarios } = state.plan;
  const withScenarios = (next: SavedScenario[]): StoredPlan => ({
    ...state,
    plan: { ...state.plan, scenarios: next },
  });
  switch (action.type) {
    case "householdEdited":
    case "balancesUpdated":
      return householdChanged(state, action);
    case "scenarioChanged":
      return withScenarios(
        scenarios.map((scenario) =>
          scenario.id === action.scenario.id ? action.scenario : scenario,
        ),
      );
    case "scenarioAdded": {
      let n = scenarios.length + 1;
      while (scenarios.some(({ name }) => name === `Scenario ${String(n)}`))
        n++;
      return withScenarios([
        ...scenarios,
        { ...action.scenario, id: action.id, name: `Scenario ${String(n)}` },
      ]);
    }
    case "scenarioRenamed": {
      const name = action.name.trim();
      if (!name) return state;
      return withScenarios(
        scenarios.map((scenario) =>
          scenario.id === action.id ? { ...scenario, name } : scenario,
        ),
      );
    }
    case "scenarioDuplicated": {
      const i = scenarios.findIndex(({ id }) => id === action.id);
      const original = scenarios[i];
      if (!original) return state;
      const copy = {
        ...original,
        id: action.copyId,
        name: `${original.name} (copy)`,
      };
      return withScenarios(scenarios.toSpliced(i + 1, 0, copy));
    }
    case "scenarioDeleted":
      if (scenarios.length === 1) return state;
      return withScenarios(scenarios.filter(({ id }) => id !== action.id));
  }
}
