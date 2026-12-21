import type { Scenario } from "@/engine";
import type { SavedScenario, StoredPlan } from "@/storedPlan/storedPlanSchema";

export type ScenarioAction =
  | { type: "scenarioEdited"; scenario: SavedScenario }
  | { type: "scenarioAdded"; id: string; scenario: Scenario }
  | { type: "scenarioRenamed"; id: string; name: string }
  | { type: "scenarioDuplicated"; id: string; copyId: string }
  | { type: "scenarioDeleted"; id: string };

export function applyScenarioAction(
  storedPlan: StoredPlan,
  action: ScenarioAction,
): StoredPlan {
  const { scenarios } = storedPlan.plan;
  const withScenarios = (next: SavedScenario[]): StoredPlan => ({
    ...storedPlan,
    plan: { ...storedPlan.plan, scenarios: next },
  });
  switch (action.type) {
    case "scenarioEdited":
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
      if (!name) return storedPlan;
      return withScenarios(
        scenarios.map((scenario) =>
          scenario.id === action.id ? { ...scenario, name } : scenario,
        ),
      );
    }
    case "scenarioDuplicated": {
      const i = scenarios.findIndex(({ id }) => id === action.id);
      const original = scenarios[i];
      if (!original) return storedPlan;
      const copy = {
        ...original,
        id: action.copyId,
        name: `${original.name} (copy)`,
      };
      return withScenarios(scenarios.toSpliced(i + 1, 0, copy));
    }
    case "scenarioDeleted":
      if (scenarios.length === 1) return storedPlan;
      return withScenarios(scenarios.filter(({ id }) => id !== action.id));
  }
}
