import { newScenario, type HouseholdProfile } from "@/engine";
import { markBalancesUpdatedAtBalanceDate } from "@/storedPlan/balancesLastUpdated";
import { SCHEMA_VERSION } from "@/storedPlan/migrations";
import type { SavedScenario, StoredPlan } from "@/storedPlan/storedPlanSchema";

/**
 * The stored plan that setup finishes with. `startedAt` is when it finishes, in milliseconds since 1970. The one saved
 * scenario in it is "Scenario 1", with the new-scenario defaults.
 */
export function newStoredPlan(
  householdProfile: HouseholdProfile,
  scenarioId: string,
  startedAt: number,
): StoredPlan {
  return {
    ...storedPlanOf(householdProfile, {
      id: scenarioId,
      name: "Scenario 1",
      ...newScenario(householdProfile),
    }),
    latestChangeAt: startedAt,
  };
}

/**
 * A stored plan of a household profile and one saved scenario. Every balance is as at the profile's balance date. The
 * plan in it has never been changed or shared. No plan passphrase has been set yet.
 */
export function storedPlanOf(
  householdProfile: HouseholdProfile,
  scenario: SavedScenario,
): StoredPlan {
  return {
    schemaVersion: SCHEMA_VERSION,
    plan: { householdProfile, scenarios: [scenario] },
    latestChangeAt: null,
    balancesLastUpdated: markBalancesUpdatedAtBalanceDate(householdProfile),
    lastShare: null,
    passphraseKey: null,
  };
}
