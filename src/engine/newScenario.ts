import {
  partners,
  scenarioLimits,
  type HouseholdProfile,
  type Range,
  type Scenario,
} from "@/engine/schema";

/**
 * The scenario a household starts from: solving for spending, with each working person retiring in the year they
 * turn 65, CPP and OAS at 65, the default assumptions and no one-time events. Each value is inside the scenario limits.
 */
export function newScenario(profile: HouseholdProfile): Scenario {
  const { people, spendingWhileWorking } = profile;
  const levers = {
    plannedRetirementYear: null,
    partTimeYears: 0,
    partTimePay: 0,
    cppStartAge: 65,
    oasStartAge: 65,
  };
  const scenario: Scenario = {
    headline: "sustainableSpending",
    // Retirement spending, like spending while working, leaves out the mortgage.
    retirementSpending: spendingWhileWorking,
    people: { first: { ...levers }, second: { ...levers } },
    // shortcut: default assumptions without their source; take them from the PAG 2026 defaults, with their source, once
    // the yearly figures are in the engine.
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
    equityPayout: null,
    mortgagePrepayments: [],
    oneTimeCosts: [],
  };
  // Only these values can fall outside their range. Every other default fits whatever the household: part-time pay
  // of $0 included.
  const limits = scenarioLimits(profile, scenario);
  scenario.retirementSpending = clamp(
    spendingWhileWorking,
    limits.retirementSpending,
  );
  for (const partner of partners) {
    const yearTurning65 = people[partner].born.year + 65;
    // Someone already retired has no range: their retirement date is past.
    const range = limits.people[partner].plannedRetirementYear;
    scenario.people[partner].plannedRetirementYear = range
      ? clamp(yearTurning65, range)
      : null;
    scenario.assumptions.deathAges[partner] = clamp(
      DEATH_AGE,
      limits.assumptions.deathAges[partner],
    );
  }
  return scenario;
}

const clamp = (value: number, { min, max }: Range) =>
  Math.min(Math.max(value, min), max);

// shortcut: one invented death age for both; take each from the planning-age table once it's in the engine.
const DEATH_AGE = 95;
