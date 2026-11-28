import { exampleHouseholdProfile, exampleScenario } from "@/engine";
import { SCHEMA_VERSION } from "@/plan/migrations";
import { balancesLastUpdatedAtBalanceDate } from "@/plan/newPlan";
import type { StoredPlan } from "@/plan/storedPlanSchema";

/** The fictional example household as a plan. It's explored in memory and never written to storage. */
export const examplePlan: StoredPlan = {
  schemaVersion: SCHEMA_VERSION,
  plan: {
    householdProfile: exampleHouseholdProfile,
    scenarios: [{ id: "example", name: "Retire at 65", ...exampleScenario }],
  },
  balancesLastUpdated: balancesLastUpdatedAtBalanceDate(
    exampleHouseholdProfile,
  ),
  lastShare: null,
  passphraseKey: null,
};
