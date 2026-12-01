import { newScenario, type HouseholdProfile } from "@/engine";
import { markBalancesUpdatedAtBalanceDate } from "@/plan/balancesLastUpdated";
import { SCHEMA_VERSION } from "@/plan/migrations";
import type { StoredPlan } from "@/plan/storedPlanSchema";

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
    balancesLastUpdated: markBalancesUpdatedAtBalanceDate(householdProfile),
    lastShare: null,
    passphraseKey: null,
  };
}
