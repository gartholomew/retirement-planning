import {
  exampleHouseholdProfile,
  exampleScenario,
} from "@/engine/exampleHousehold";
import type {
  HouseholdProfile,
  Mortgage,
  PerPartner,
  Person,
  PersonLevers,
  Scenario,
} from "@/engine/schema";

// Builders for tests. A test sets every fact its expectations depend on, and the example household, which opens,
// fills in the rest.

type ProfileFacts = Partial<Omit<HouseholdProfile, "people">> &
  Partial<PerPartner<Partial<Person>>>;

export function profileWith({
  first,
  second,
  ...facts
}: ProfileFacts): HouseholdProfile {
  const { people } = exampleHouseholdProfile;
  return {
    ...exampleHouseholdProfile,
    ...facts,
    people: {
      first: { ...people.first, ...first },
      second: { ...people.second, ...second },
    },
  };
}

export const mortgageWith = (facts: Partial<Mortgage>): Mortgage => ({
  balance: 385_000,
  rate: 0.0419,
  regularPayment: 2_100,
  paymentsPerYear: 12,
  termEnd: { year: 2028, month: 6 },
  amountFirstBorrowed: 480_000,
  ...facts,
});

// FCAC, "Interest on mortgages", figure 1: $300,000 over 25 years at 2.50% is $1,343.90 a month.
// https://www.canada.ca/en/financial-consumer-agency/services/mortgages/interest-on-mortgages.html
export const fcacMortgage = mortgageWith({
  balance: 300_000,
  rate: 0.025,
  regularPayment: 1_343.9,
  paymentsPerYear: 12,
});

type ScenarioFacts = Partial<Omit<Scenario, "people" | "assumptions">> &
  Partial<PerPartner<Partial<PersonLevers>>> & {
    deathAges?: Partial<PerPartner<number>>;
  };

export function scenarioWith({
  first,
  second,
  deathAges,
  ...facts
}: ScenarioFacts): Scenario {
  const { people, assumptions } = exampleScenario;
  return {
    ...exampleScenario,
    ...facts,
    people: {
      first: { ...people.first, ...first },
      second: { ...people.second, ...second },
    },
    assumptions: {
      ...assumptions,
      deathAges: { ...assumptions.deathAges, ...deathAges },
    },
  };
}
