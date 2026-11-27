import { eachPartner, newScenario, type HouseholdProfile } from "@/engine";
import { SCHEMA_VERSION } from "@/plan/migrations";
import type { PositionUpdateMonths, StoredPlan } from "@/plan/storedPlanSchema";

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
    positionUpdateMonths: updateMonthsAtBalanceDate(householdProfile),
    lastShare: null,
    passphraseKey: null,
  };
}

/** Every balance counted as updated in the balance date's month, as setup counts them. */
export function updateMonthsAtBalanceDate({
  balanceDate,
  mortgage,
}: HouseholdProfile): PositionUpdateMonths {
  const months = { balance: balanceDate, roomLeft: balanceDate };
  return {
    people: eachPartner(() => ({
      rrsp: months,
      tfsa: months,
      nonRegistered: { balance: balanceDate, bookValue: balanceDate },
    })),
    mortgageBalance: mortgage && balanceDate,
  };
}
