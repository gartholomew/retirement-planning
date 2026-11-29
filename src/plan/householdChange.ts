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
 * A changed household profile. "householdEdited" marks only the people whose balances changed, and the mortgage
 * balance if it changed. "balancesUpdated" marks every balance, changed or not.
 */
export interface HouseholdAction {
  type: "householdEdited" | "balancesUpdated";
  /** Its balance date is replaced by the latest of the balances last updated. */
  householdProfile: HouseholdProfile;
  /** The clock's month. Each balance the action marks counts as last updated in it. */
  thisMonth: YearMonth;
}

export interface ScenarioKnockOnChanges extends Pick<
  SavedScenario,
  "id" | "name"
> {
  knockOnChanges: KnockOnChange[];
}

/**
 * The plan with the action's profile, each balance it marks as updated this month, a balance date to match, and each
 * saved scenario back inside its scenario limits.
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
  const balancesLastUpdated = balancesLastUpdatedAfter(state, action);
  // Not thisMonth, since an edit may update no balance.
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

function balancesLastUpdatedAfter(
  { plan, balancesLastUpdated }: StoredPlan,
  { type, householdProfile, thisMonth }: HouseholdAction,
): BalancesLastUpdated {
  const { people, mortgage } = plan.householdProfile;
  const marked = <Month extends YearMonth | null>(
    changed: boolean,
    month: Month,
  ) => (type === "balancesUpdated" || changed ? thisMonth : month);
  return {
    people: eachPartner((partner) =>
      marked(
        balancesChanged(people[partner], householdProfile.people[partner]),
        balancesLastUpdated.people[partner],
      ),
    ),
    // A removed mortgage has no balance to mark, and an added one's balance has changed.
    mortgage:
      householdProfile.mortgage &&
      marked(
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
