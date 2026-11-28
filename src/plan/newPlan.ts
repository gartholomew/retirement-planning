import { eachPartner, newScenario, type HouseholdProfile } from "@/engine";
import { SCHEMA_VERSION } from "@/plan/migrations";
import type { BalancesLastUpdated, StoredPlan } from "@/plan/storedPlanSchema";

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

/** Every balance counted as updated in the balance date's month, as setup counts them. */
export function balancesLastUpdatedAtBalanceDate({
  balanceDate,
  mortgage,
}: HouseholdProfile): BalancesLastUpdated {
  return {
    people: eachPartner(() => balanceDate),
    mortgage: mortgage && balanceDate,
  };
}
