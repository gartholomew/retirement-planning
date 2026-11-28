import {
  eachPartner,
  type HouseholdProfile,
  type Person,
  type YearMonth,
} from "@/engine";
import {
  balanceDateOf,
  type BalancesLastUpdated,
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

/** The plan with the action's profile, each balance it marks as updated this month, and a balance date to match. */
export function householdChanged(
  state: StoredPlan,
  action: HouseholdAction,
): StoredPlan {
  const balancesLastUpdated = balancesLastUpdatedAfter(state, action);
  // The latest of the balances last updated, not the clock's month, as the stored plan requires.
  const balanceDate = balanceDateOf(balancesLastUpdated);
  return {
    ...state,
    plan: {
      ...state.plan,
      householdProfile: { ...action.householdProfile, balanceDate },
    },
    balancesLastUpdated,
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
