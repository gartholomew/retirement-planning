import {
  eachPartner,
  partners,
  type HouseholdProfile,
  type PerPartner,
  type Scenario,
} from "@/engine/schema";
import { careerPay, retirementDatesOf } from "@/engine/projection/person";
import {
  projectionYears,
  type ProjectionYear,
} from "@/engine/projection/projectionYear";
import { householdSpending } from "@/engine/projection/spending";

/** A scenario projected year by year, and what it comes to. */
export interface Projection {
  years: YearRow[];
}

/** A projection year's amounts, in future dollars. */
export interface YearRow {
  year: number;
  /** This year's prices as a multiple of the balance date's year's. Dividing an amount by it gives today's dollars. */
  priceIndex: number;
  people: PerPartner<PersonYear>;
  /** The household's living spending: spending while working, or retirement spending. */
  spending: number;
}

export interface PersonYear {
  /** Career pay. */
  pay: number;
}

/** Projects a scenario from the end of the balance date's month to the last death. */
// shortcut: a plain projection whatever the headline, with no tax; solve for the headline and add tax once the solvers
// and the tax rules exist.
export function runScenario(
  profile: HouseholdProfile,
  scenario: Scenario,
): Projection {
  const { people, balanceDate } = profile;
  const retirementDates = retirementDatesOf(balanceDate, scenario);
  // Each person dies on 31 December of the year they reach their death age.
  const lastDeathYear = Math.max(
    ...partners.map(
      (partner) =>
        people[partner].born.year + scenario.assumptions.deathAges[partner],
    ),
  );
  const years = projectionYears(
    balanceDate,
    scenario.assumptions,
    lastDeathYear,
  ).map((thisYear) => yearRow(profile, scenario, retirementDates, thisYear));
  return { years };
}

function yearRow(
  profile: HouseholdProfile,
  scenario: Scenario,
  retirementDates: PerPartner<number>,
  thisYear: ProjectionYear,
): YearRow {
  const pay = eachPartner((partner) =>
    careerPay(profile.people[partner], retirementDates[partner], thisYear),
  );
  return {
    year: thisYear.year,
    priceIndex: thisYear.priceIndex,
    people: eachPartner((partner) => ({ pay: pay[partner] })),
    spending: householdSpending(profile, scenario, retirementDates, thisYear),
  };
}
