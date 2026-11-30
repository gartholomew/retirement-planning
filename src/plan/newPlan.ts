import { eachPartner, newScenario, type HouseholdProfile } from "@/engine";
import { SCHEMA_VERSION } from "@/plan/migrations";
import type {
  BalancesLastUpdated,
  PassphraseKey,
  Plan,
  StoredPlan,
} from "@/plan/storedPlanSchema";

/** The plan setup finishes with: the household profile and a first scenario with the new-scenario defaults. */
export function newPlan(
  householdProfile: HouseholdProfile,
  scenarioId: string,
): StoredPlan {
  return {
    schemaVersion: SCHEMA_VERSION,
    plan: {
      householdProfile,
      scenarios: [
        {
          id: scenarioId,
          name: "Scenario 1",
          ...newScenario(householdProfile),
        },
      ],
    },
    balancesLastUpdated: balancesLastUpdatedAtBalanceDate(householdProfile),
    lastShare: null,
    passphraseKey: null,
  };
}

/**
 * The plan a browser keeps when it takes a link's plan: with the link's passphrase key, shared when the link was made,
 * and every balance marked as updated in the link's balance date's month.
 */
export function storedPlanFromLink(
  plan: Plan,
  passphraseKey: PassphraseKey,
  sharedAt: number,
): StoredPlan {
  return {
    schemaVersion: SCHEMA_VERSION,
    plan,
    balancesLastUpdated: balancesLastUpdatedAtBalanceDate(
      plan.householdProfile,
    ),
    lastShare: { at: sharedAt, plan },
    passphraseKey,
  };
}

/** Every balance marked as updated in the balance date's month, as setup marks them. */
export function balancesLastUpdatedAtBalanceDate({
  balanceDate,
  mortgage,
}: HouseholdProfile): BalancesLastUpdated {
  return {
    people: eachPartner(() => balanceDate),
    mortgage: mortgage && balanceDate,
  };
}
