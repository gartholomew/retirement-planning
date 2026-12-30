import {
  scenarioInsideLimits,
  type HouseholdProfile,
  type KnockOnChange,
  type YearMonth,
} from "@/engine";
import {
  balanceDateOf,
  markBalancesUpdated,
} from "@/storedPlan/balancesLastUpdated";
import type { SavedScenario, StoredPlan } from "@/storedPlan/storedPlanSchema";

/**
 * A changed household profile. "householdEdited" marks as updated only the people whose balances changed, and the
 * mortgage balance if it changed. "balancesUpdated" marks every balance as updated, changed or not.
 */
export interface HouseholdAction {
  type: "householdEdited" | "balancesUpdated";
  /** Its balance date is replaced by the latest of the balances last updated. */
  householdProfile: HouseholdProfile;
  /** Each balance the action marks as updated was last updated in it. */
  clockMonth: YearMonth;
}

/** A saved scenario as a household action changed it, with its knock-on changes. */
export interface ChangedScenario extends SavedScenario {
  knockOnChanges: KnockOnChange[];
}

/**
 * The stored plan with the action's household profile, each balance it marks as updated in the clock's month, a balance
 * date that's the latest of the balances last updated, and each saved scenario back inside its scenario limits. The
 * changed scenarios list each saved scenario the action changes, for a screen to show before it makes the change.
 * `applyStoredPlanAction` checks the stored plan, and this function doesn't. A screen can trust the changed scenarios
 * unchecked, since `householdDraftCheck` gives no household profile while it refuses anything, and knock-on changes
 * leave no refusals.
 */
export function applyHouseholdAction(
  storedPlan: StoredPlan,
  action: HouseholdAction,
): { storedPlan: StoredPlan; changedScenarios: ChangedScenario[] } {
  const balancesLastUpdated = markBalancesUpdated(storedPlan, action);
  // The balance date isn't the clock's month, since an edit may mark no balance as updated.
  const householdProfile = {
    ...action.householdProfile,
    balanceDate: balanceDateOf(balancesLastUpdated),
  };
  const insideLimits = storedPlan.plan.scenarios.map((scenario) =>
    scenarioInsideLimits(householdProfile, scenario),
  );
  return {
    storedPlan: {
      ...storedPlan,
      plan: {
        ...storedPlan.plan,
        householdProfile,
        scenarios: insideLimits.map(({ scenario }) => scenario),
      },
      balancesLastUpdated,
    },
    changedScenarios: insideLimits.flatMap(({ scenario, knockOnChanges }) =>
      knockOnChanges.length ? [{ ...scenario, knockOnChanges }] : [],
    ),
  };
}
