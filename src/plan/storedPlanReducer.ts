import {
  applyHouseholdAction,
  type HouseholdAction,
} from "@/plan/householdAction";
import {
  applyScenarioAction,
  type ScenarioAction,
} from "@/plan/scenarioAction";
import { storedPlanSchema, type StoredPlan } from "@/plan/storedPlanSchema";

// New ids and the clock's month come in the action, so the same action on the same stored plan always gives the same result.
export type StoredPlanAction = HouseholdAction | ScenarioAction;

/** The reducer behind the UI's one `useReducer`, which holds the stored plan. It ignores an action that would leave the stored plan refused, so the next load always opens it. */
export function storedPlanReducer(
  state: StoredPlan,
  action: StoredPlanAction,
): StoredPlan {
  const next = nextState(state, action);
  const result = storedPlanSchema.safeParse(next);
  if (result.success) return next;
  // A caller checks a change before dispatching it. A refused action means a caller skipped that check.
  console.error(
    `storedPlanReducer ignored a ${action.type} the stored plan refuses:`,
    result.error.issues,
  );
  return state;
}

function nextState(state: StoredPlan, action: StoredPlanAction): StoredPlan {
  switch (action.type) {
    case "householdEdited":
    case "balancesUpdated":
      return applyHouseholdAction(state, action).storedPlan;
    case "scenarioEdited":
    case "scenarioAdded":
    case "scenarioRenamed":
    case "scenarioDuplicated":
    case "scenarioDeleted":
      return applyScenarioAction(state, action);
  }
}
