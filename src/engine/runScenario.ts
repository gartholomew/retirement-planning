import {
  openingYearOf,
  partners,
  type HouseholdProfile,
  type Scenario,
} from "@/engine/schema";

/** A scenario projected year by year, and what it comes to. */
export interface Projection {
  years: ProjectionYear[];
}

/** One year of a projection. Amounts are in future dollars. */
export interface ProjectionYear {
  year: number;
  /** This year's prices as a multiple of the balance date's year's. Dividing an amount by it gives today's dollars. */
  priceIndex: number;
}

/** Projects a scenario from the end of the balance date's month to the last death. */
// shortcut: a plain projection whatever the headline, with no tax; solve for the headline and add tax once the solvers
// and the tax rules exist.
export function runScenario(
  profile: HouseholdProfile,
  scenario: Scenario,
): Projection {
  const { people, balanceDate } = profile;
  // Each person dies on 31 December of the year they reach their death age.
  const lastDeathYear = Math.max(
    ...partners.map(
      (partner) =>
        people[partner].born.year + scenario.assumptions.deathAges[partner],
    ),
  );
  const years: ProjectionYear[] = [];
  for (let year = openingYearOf(balanceDate); year <= lastDeathYear; year++)
    years.push(projectedYear(profile, scenario, year));
  return { years };
}

function projectedYear(
  { balanceDate }: HouseholdProfile,
  { assumptions }: Scenario,
  year: number,
): ProjectionYear {
  const yearsSinceBalanceDateYear = year - balanceDate.year;
  const priceIndex = (1 + assumptions.inflation) ** yearsSinceBalanceDateYear;
  return { year, priceIndex };
}
