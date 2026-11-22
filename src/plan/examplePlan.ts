import { exampleHouseholdProfile, exampleScenario } from "@/engine";
import { SCHEMA_VERSION } from "@/plan/migrations";
import type { StoredPlan } from "@/plan/storedPlanSchema";

const { balanceDate } = exampleHouseholdProfile;
const personUpdateMonths = {
  rrsp: { balance: balanceDate, roomLeft: balanceDate },
  tfsa: { balance: balanceDate, roomLeft: balanceDate },
  nonRegistered: { balance: balanceDate, bookValue: balanceDate },
};

/** The fictional example household as a plan. It's explored in memory and never written to storage. */
export const examplePlan: StoredPlan = {
  schemaVersion: SCHEMA_VERSION,
  plan: {
    householdProfile: exampleHouseholdProfile,
    scenarios: [{ id: "example", name: "Retire at 65", ...exampleScenario }],
  },
  positionUpdateMonths: {
    people: { first: personUpdateMonths, second: personUpdateMonths },
    mortgageBalance: balanceDate,
  },
  lastShare: null,
  passphraseKey: null,
};
