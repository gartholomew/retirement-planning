import {
  applyHouseholdAction,
  type HouseholdAction,
} from "@/storedPlan/householdAction";
import {
  applyScenarioAction,
  type ScenarioAction,
} from "@/storedPlan/scenarioAction";
import {
  applySharingAction,
  type SharingAction,
} from "@/storedPlan/sharingAction";
import { storedPlanCheck } from "@/storedPlan/storedPlanCheck";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";
import { updateFirstUnsharedChangeAt } from "@/storedPlan/unsharedChanges";

// New ids, the clock's month and a new passphrase key come in the action, so the same action at the same time on the same
// stored plan always gives the same result.
export type StoredPlanAction = HouseholdAction | ScenarioAction | SharingAction;

/**
 * The stored plan after an action made at `changedAt`, in milliseconds since 1970. It ignores an action that would leave
 * the stored plan refused, so the next load always opens it.
 */
export function applyStoredPlanAction(
  storedPlan: StoredPlan,
  action: StoredPlanAction,
  changedAt: number,
): StoredPlan {
  const changedStoredPlan = updateFirstUnsharedChangeAt(
    storedPlanAfter(storedPlan, action, changedAt),
    changedAt,
  );
  const { refusals } = storedPlanCheck(changedStoredPlan);
  if (refusals.length === 0) return changedStoredPlan;
  // A caller checks a change before making it. A refused action means a caller skipped that check.
  console.error(
    `applyStoredPlanAction ignored a ${action.type} the stored plan refuses:`,
    refusals,
  );
  return storedPlan;
}

function storedPlanAfter(
  storedPlan: StoredPlan,
  action: StoredPlanAction,
  changedAt: number,
): StoredPlan {
  switch (action.type) {
    case "householdEdited":
    case "balancesUpdated":
      return applyHouseholdAction(storedPlan, action).storedPlan;
    case "scenarioEdited":
    case "scenarioAdded":
    case "scenarioRenamed":
    case "scenarioDuplicated":
    case "scenarioDeleted":
      return applyScenarioAction(storedPlan, action);
    case "passphraseSet":
    case "planShared":
      return applySharingAction(storedPlan, action, changedAt);
  }
}
