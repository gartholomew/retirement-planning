import {
  scenarioInsideLimits,
  type HouseholdProfile,
  type KnockOnChange,
  type YearMonth,
} from "@/engine";
import {
  balanceDateOf,
  markBalancesUpdated,
  type BalancesLastUpdated,
} from "@/plan/balancesLastUpdated";
import type { SavedScenario, StoredPlan } from "@/plan/storedPlanSchema";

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

export interface ScenarioKnockOnChanges extends Pick<
  SavedScenario,
  "id" | "name"
> {
  knockOnChanges: KnockOnChange[];
}

/**
 * The plan with the action's profile, each balance it marks as updated in the clock's month, a balance date to match,
 * and each saved scenario back inside its scenario limits.
 */
export function householdChanged(
  state: StoredPlan,
  action: HouseholdAction,
): StoredPlan {
  const balancesLastUpdated = markBalancesUpdated(state, action);
  const householdProfile = withBalanceDate(
    action.householdProfile,
    balancesLastUpdated,
  );
  return {
    ...state,
    plan: {
      ...state.plan,
      householdProfile,
      scenarios: state.plan.scenarios.map(
        (scenario) => scenarioInsideLimits(householdProfile, scenario).scenario,
      ),
    },
    balancesLastUpdated,
  };
}

/**
 * Only the saved scenarios a household action changes, so a screen can list them before dispatching the action. It
 * skips the stored plan's check, since the household steps refuse an impossible profile and knock-on changes leave no
 * refusals.
 */
export function knockOnChangesOf(
  action: HouseholdAction,
  storedPlan: StoredPlan,
): ScenarioKnockOnChanges[] {
  const householdProfile = withBalanceDate(
    action.householdProfile,
    markBalancesUpdated(storedPlan, action),
  );
  return storedPlan.plan.scenarios.flatMap(({ id, name, ...scenario }) => {
    const { knockOnChanges } = scenarioInsideLimits(householdProfile, scenario);
    return knockOnChanges.length ? [{ id, name, knockOnChanges }] : [];
  });
}

/** The balance date isn't the clock's month, since an edit may mark no balance as updated. */
const withBalanceDate = (
  householdProfile: HouseholdProfile,
  balancesLastUpdated: BalancesLastUpdated,
): HouseholdProfile => ({
  ...householdProfile,
  balanceDate: balanceDateOf(balancesLastUpdated),
});
