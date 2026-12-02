import type { HouseholdProfile } from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario/scenario";
import { scenarioInsideLimits } from "@/engine/scenario/scenarioCheck";

/**
 * The scenario a household starts from: solving for spending, with each working person retiring in the year they
 * turn 65, CPP and OAS at 65, the default assumptions and no one-time events. Each value is inside the scenario limits.
 */
export function newScenario(profile: HouseholdProfile): Scenario {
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
      retirementSpending: profile.spendingWhileWorking,
      people: { first: { ...personLevers }, second: { ...personLevers } },
    },
    // TODO(https://github.com/gartholomew/retirement-planning/issues/248): shortcut: default assumptions without source
    // labels; take every assumption but the death ages, each with its source label, from the engine's rules module.
    assumptions: {
      investmentReturn: 0.048,
      inflation: 0.021,
      wageGrowth: 0.031,
      survivorSpending: 0.7,
      nonRegisteredInterestShare: 0.55,
      deathAges: { first: DEATH_AGE, second: DEATH_AGE },
      mortgageRenewalRate: 0.044,
      mortgagePrepaymentPrivilege: 0.15,
    },
    oneTimeEvents: {
      equityPayout: null,
      mortgagePrepayments: [],
      oneTimeCosts: [],
    },
  };
  return scenarioInsideLimits(profile, defaults).scenario;
}

// TODO(https://github.com/gartholomew/retirement-planning/issues/77): shortcut: one death age for both; give each
// person their default death age from the planning-age table.
const DEATH_AGE = 95;
