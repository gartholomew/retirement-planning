import {
  eachPartner,
  openingYearOf,
  partners,
  type HouseholdProfile,
  type PerPartner,
  type Scenario,
  type YearMonth,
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
  const retirementYears = retirementYearsOf(balanceDate, scenario);
  // Each person dies on 31 December of the year they reach their death age.
  const lastDeathYear = Math.max(
    ...partners.map(
      (partner) =>
        people[partner].born.year + scenario.assumptions.deathAges[partner],
    ),
  );
  const years: ProjectionYear[] = [];
  for (let year = openingYearOf(balanceDate); year <= lastDeathYear; year++)
    years.push(projectedYear(profile, scenario, retirementYears, year));
  return { years };
}

/** Each person's first year without career pay. */
function retirementYearsOf(
  balanceDate: YearMonth,
  { people }: Scenario,
): PerPartner<number> {
  // Someone already retired has no retirement date: their career pay ended before the balance date.
  return eachPartner(
    (partner) => people[partner].plannedRetirementYear ?? balanceDate.year,
  );
}

function projectedYear(
  { people, balanceDate, spendingWhileWorking }: HouseholdProfile,
  { retirementSpending, assumptions }: Scenario,
  retirementYears: PerPartner<number>,
  year: number,
): ProjectionYear {
  const { inflation, wageGrowth } = assumptions;
  // The opening year's regular flows are scaled to its months.
  const yearFraction =
    year === balanceDate.year ? (12 - balanceDate.month) / 12 : 1;
  const yearsSinceBalanceDateYear = year - balanceDate.year;
  const priceIndex = (1 + inflation) ** yearsSinceBalanceDateYear;
  const pay = eachPartner((partner) =>
    year < retirementYears[partner]
      ? people[partner].pay *
        (1 + wageGrowth) ** yearsSinceBalanceDateYear *
        yearFraction
      : 0,
  );
  // Both spending figures are in today's dollars.
  const spending =
    (year < firstRetirementYear(retirementYears)
      ? spendingWhileWorking
      : retirementSpending) *
    priceIndex *
    yearFraction;
  return {
    year,
    priceIndex,
    people: eachPartner((partner) => ({ pay: pay[partner] })),
    spending,
  };
}

const firstRetirementYear = (retirementYears: PerPartner<number>) =>
  Math.min(retirementYears.first, retirementYears.second);
