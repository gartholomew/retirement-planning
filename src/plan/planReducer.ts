import type { Scenario } from "@/engine";
import type { SavedScenario, StoredPlan } from "@/plan/storedPlanSchema";

// New ids come in the action, so the reducer stays pure.
export type PlanAction =
  | { type: "scenarioChanged"; scenario: SavedScenario }
  | { type: "scenarioAdded"; id: string; scenario: Scenario }
  | { type: "scenarioRenamed"; id: string; name: string }
  | { type: "scenarioDuplicated"; id: string; copyId: string }
  | { type: "scenarioDeleted"; id: string };

/** The reducer behind the UI's one `useReducer`, which holds the plan as it's stored. */
export function planReducer(state: StoredPlan, action: PlanAction): StoredPlan {
  const { scenarios } = state.plan;
  const withScenarios = (next: SavedScenario[]): StoredPlan => ({
    ...state,
    plan: { ...state.plan, scenarios: next },
  });
  switch (action.type) {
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
