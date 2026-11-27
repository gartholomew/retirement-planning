import { exampleHouseholdProfile, exampleScenario } from "@/engine";
import { SCHEMA_VERSION } from "@/plan/migrations";
import { updateMonthsAtBalanceDate } from "@/plan/newPlan";
import type { StoredPlan } from "@/plan/storedPlanSchema";

/** The fictional example household as a plan. It's explored in memory and never written to storage. */
export const examplePlan: StoredPlan = {
  schemaVersion: SCHEMA_VERSION,
  plan: {
    householdProfile: exampleHouseholdProfile,
    scenarios: [{ id: "example", name: "Retire at 65", ...exampleScenario }],
  },
  positionUpdateMonths: updateMonthsAtBalanceDate(exampleHouseholdProfile),
  lastShare: null,
  passphraseKey: null,
};
