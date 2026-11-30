import {
  eachPartner,
  scenarioInsideLimits,
  type HouseholdProfile,
  type KnockOnChange,
  type Person,
  type YearMonth,
} from "@/engine";
import {
  balanceDateOf,
  type BalancesLastUpdated,
  type SavedScenario,
  type StoredPlan,
} from "@/plan/storedPlanSchema";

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
  return afterHouseholdAction(state, action).storedPlan;
}

/** Only the saved scenarios a household action changes, so a screen can list them before dispatching. */
export function scenarioKnockOnChanges(
  state: StoredPlan,
  action: HouseholdAction,
): ScenarioKnockOnChanges[] {
  return afterHouseholdAction(state, action).scenarioKnockOnChanges;
}

function afterHouseholdAction(state: StoredPlan, action: HouseholdAction) {
  const balancesLastUpdated = balancesLastUpdatedWith(action, state);
  // Not clockMonth, since an edit may mark no balance as updated.
  const balanceDate = balanceDateOf(balancesLastUpdated);
  const householdProfile = { ...action.householdProfile, balanceDate };
  const scenariosInsideLimits = state.plan.scenarios.map((scenario) =>
    scenarioInsideLimits(householdProfile, scenario),
  );
  return {
    storedPlan: {
      ...state,
      plan: {
        ...state.plan,
        householdProfile,
        scenarios: scenariosInsideLimits.map(({ scenario }) => scenario),
      },
      balancesLastUpdated,
    },
    scenarioKnockOnChanges: scenariosInsideLimits
      .filter(({ knockOnChanges }) => knockOnChanges.length)
      .map(({ scenario: { id, name }, knockOnChanges }) => ({
        id,
        name,
        knockOnChanges,
      })),
  };
}

function balancesLastUpdatedWith(
  { type, householdProfile, clockMonth }: HouseholdAction,
  { plan, balancesLastUpdated }: StoredPlan,
): BalancesLastUpdated {
  const { people, mortgage } = plan.householdProfile;
  const lastUpdatedOnceMarked = <Month extends YearMonth | null>(
    changed: boolean,
    lastUpdated: Month,
  ) => (type === "balancesUpdated" || changed ? clockMonth : lastUpdated);
  return {
    people: eachPartner((partner) =>
      lastUpdatedOnceMarked(
        balancesChanged(people[partner], householdProfile.people[partner]),
        balancesLastUpdated.people[partner],
      ),
    ),
    // A removed mortgage has no balance to mark as updated, and an added one's balance has changed.
    mortgage:
      householdProfile.mortgage &&
      lastUpdatedOnceMarked(
        householdProfile.mortgage.balance !== mortgage?.balance,
        balancesLastUpdated.mortgage,
      ),
  };
}

/** Whether any of a person's balances, room left or book value differ. */
function balancesChanged(before: Person, after: Person) {
  const afterBalances = balancesOf(after);
  return balancesOf(before).some((balance, i) => balance !== afterBalances[i]);
}

const balancesOf = ({ rrsp, tfsa, nonRegistered }: Person) => [
  rrsp.balance,
  rrsp.roomLeft,
  tfsa.balance,
  tfsa.roomLeft,
  nonRegistered.balance,
  nonRegistered.bookValue,
];
