import { newScenario, type HouseholdProfile } from "@/engine";
import { markBalancesUpdatedAtBalanceDate } from "@/storedPlan/balancesLastUpdated";
import { SCHEMA_VERSION } from "@/storedPlan/migrations";
import type { SavedScenario, StoredPlan } from "@/storedPlan/storedPlanSchema";

/** The stored plan setup finishes with. The one saved scenario in it is "Scenario 1", with the new-scenario defaults. */
export function newStoredPlan(
  householdProfile: HouseholdProfile,
  scenarioId: string,
): StoredPlan {
  return storedPlanOf(householdProfile, {
    id: scenarioId,
    name: "Scenario 1",
    ...newScenario(householdProfile),
  });
}

/**
 * A stored plan of a household profile and one saved scenario. Every balance is as at the profile's balance date. The
 * plan in it has never been shared. No plan passphrase has been set yet.
 */
export function storedPlanOf(
  householdProfile: HouseholdProfile,
  scenario: SavedScenario,
): StoredPlan {
  return {
    schemaVersion: SCHEMA_VERSION,
    plan: { householdProfile, scenarios: [scenario] },
    balancesLastUpdated: markBalancesUpdatedAtBalanceDate(householdProfile),
    lastShare: null,
    firstUnsharedChangeAt: null,
    passphraseKey: null,
  };
}
