import {
  eachPartner,
  monthsSinceYearZero,
  perPartner,
  yearMonthSchema,
  z,
  type HouseholdProfile,
  type PerPartner,
  type Person,
  type Refusal,
  type YearMonth,
} from "@/engine";
import type { HouseholdAction } from "@/storedPlan/householdAction";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";

/** The month each person's balances, and the mortgage balance, were last updated. The latest is the balance date. */
export interface BalancesLastUpdated {
  people: PerPartner<YearMonth>;
  /** null when there's no mortgage. */
  mortgage: YearMonth | null;
}

/** Why the planner refuses a value in the balances last updated. */
export type BalancesLastUpdatedRefusalReason =
  { kind: "mortgageMonthMismatch" } | { kind: "balanceDateNotLatest" };

export const balancesLastUpdatedSchema = z.strictObject({
  people: perPartner(yearMonthSchema),
  mortgage: yearMonthSchema.nullable(),
});

/** The balances last updated a new stored plan starts with. */
export function markBalancesUpdatedAtBalanceDate({
  balanceDate,
  mortgage,
}: HouseholdProfile): BalancesLastUpdated {
  return {
    people: eachPartner(() => balanceDate),
    mortgage: mortgage && balanceDate,
  };
}

/** The stored plan's balances last updated, with each balance the action updates marked as updated in the clock's month. */
export function markBalancesUpdated(
  { plan, balancesLastUpdated }: StoredPlan,
  { type, householdProfile, clockMonth }: HouseholdAction,
): BalancesLastUpdated {
  const { people, mortgage } = plan.householdProfile;
  const lastUpdatedOnceMarked = <Month extends YearMonth | null>(
    changed: boolean,
    lastUpdated: Month,
  ) => (type === "balancesUpdated" || changed ? clockMonth : lastUpdated);
  return {
    people: eachPartner((partnerKey) =>
      lastUpdatedOnceMarked(
        balancesChanged(
          people[partnerKey],
          householdProfile.people[partnerKey],
        ),
        balancesLastUpdated.people[partnerKey],
      ),
    ),
    // A removed mortgage has no balance to mark as updated. An added mortgage's balance counts as changed.
    mortgage:
      householdProfile.mortgage &&
      lastUpdatedOnceMarked(
        householdProfile.mortgage.balance !== mortgage?.balance,
        balancesLastUpdated.mortgage,
      ),
  };
}

export function balanceDateOf({ people, mortgage }: BalancesLastUpdated) {
  return [people.partnerA, people.partnerB, mortgage]
    .filter((month) => month !== null)
    .reduce((latest, month) =>
      monthsSinceYearZero(month) > monthsSinceYearZero(latest) ? month : latest,
    );
}

/**
 * A month for the mortgage balance without a mortgage, or none with one, and a balance date that isn't the latest of the
 * balances last updated. Each refusal's path starts at the stored plan, which holds the household profile and the
 * balances last updated.
 */
export function balancesLastUpdatedRefusals(
  householdProfile: HouseholdProfile,
  balancesLastUpdated: BalancesLastUpdated,
): Refusal<BalancesLastUpdatedRefusalReason>[] {
  return [
    ...((householdProfile.mortgage === null) !==
    (balancesLastUpdated.mortgage === null)
      ? [
          {
            path: ["balancesLastUpdated", "mortgage"],
            reason: { kind: "mortgageMonthMismatch" } as const,
          },
        ]
      : []),
    ...(monthsSinceYearZero(householdProfile.balanceDate) !==
    monthsSinceYearZero(balanceDateOf(balancesLastUpdated))
      ? [
          {
            path: ["plan", "householdProfile", "balanceDate"],
            reason: { kind: "balanceDateNotLatest" } as const,
          },
        ]
      : []),
  ];
}

/** Whether any of a person's balances, stated contribution room, uncounted contributions or book value differ. */
function balancesChanged(before: Person, after: Person) {
  const afterBalances = balancesOf(after);
  return balancesOf(before).some((balance, i) => balance !== afterBalances[i]);
}

const balancesOf = ({ rrsp, tfsa, nonRegistered }: Person) => [
  rrsp.balance,
  rrsp.statedContributionRoom,
  rrsp.uncountedContributions,
  tfsa.balance,
  tfsa.statedContributionRoom,
  tfsa.uncountedContributions,
  nonRegistered.balance,
  nonRegistered.bookValue,
];
