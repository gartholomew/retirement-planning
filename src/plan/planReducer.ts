import { householdChanged, type HouseholdAction } from "@/plan/householdChange";
import { scenariosChanged, type ScenarioAction } from "@/plan/scenarioChange";
import { storedPlanSchema, type StoredPlan } from "@/plan/storedPlanSchema";

// New ids and the clock's month come in the action, so the same action on the same plan always gives the same result.
export type PlanAction = HouseholdAction | ScenarioAction;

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
  switch (action.type) {
    case "householdEdited":
    case "balancesUpdated":
      return householdChanged(state, action);
    case "scenarioEdited":
    case "scenarioAdded":
    case "scenarioRenamed":
    case "scenarioDuplicated":
    case "scenarioDeleted":
      return scenariosChanged(state, action);
  }
}
