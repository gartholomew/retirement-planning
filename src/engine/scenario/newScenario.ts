import type { HouseholdProfile } from "@/engine/householdProfile";
import { defaultAssumptionValues } from "@/engine/defaultAssumptions";
import type { Scenario } from "@/engine/scenario/scenario";
import { scenarioInsideLimits } from "@/engine/scenario/scenarioCheck";

/**
 * The scenario a household starts from: solving for spending, with each working person retiring in the year they
 * turn 65, CPP and OAS at 65, the default assumptions and no one-time events. Each value is inside the scenario limits.
 */
export function newScenario(householdProfile: HouseholdProfile): Scenario {
  const personLevers = {
    // Inside the scenario limits, a working person with no retirement date retires in the year they turn 65.
    plannedRetirementYear: null,
    partTimeYears: 0,
    partTimePay: 0,
    cppStartAge: 65,
    oasStartAge: 65,
  };
  const defaults: Scenario = {
    levers: {
      solvedFor: "sustainableSpending",
      // Retirement spending, like spending while working, leaves out the mortgage.
      retirementSpending: householdProfile.spendingWhileWorking,
      people: { partnerA: { ...personLevers }, partnerB: { ...personLevers } },
    },
    assumptions: {
      ...defaultAssumptionValues,
      deathAges: { partnerA: DEATH_AGE, partnerB: DEATH_AGE },
    },
    oneTimeEvents: {
      equityPayout: null,
      mortgagePrepayments: [],
      oneTimeCosts: [],
    },
  };
  return scenarioInsideLimits(householdProfile, defaults).scenario;
}

// TODO(https://github.com/gartholomew/retirement-planning/issues/77): shortcut: one death age for both; give each
// person their default death age from the planning-age table.
const DEATH_AGE = 95;
