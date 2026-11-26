import {
  eachPartner,
  openingYearOf,
  partners,
  projectionYearMonths,
  type Assumptions,
  type HouseholdProfile,
  type PerPartner,
  type Scenario,
  type YearMonth,
} from "@/engine/schema";

/**
 * What a projection year is like before any money moves: who is in their career job, and how prices, wages and
 * investments grow.
 */
export interface ProjectionYear {
  year: number;
  /** Whether the year is before each person's retirement date. */
  inCareerJob: PerPartner<boolean>;
  /** Whether the year is the first retirement date's year or later. */
  retirementStarted: boolean;
  /** This year's prices as a multiple of the balance date's year's. Dividing an amount by it gives today's dollars. */
  priceIndex: number;
  /** A yearly amount as it was in the balance date's year, risen with prices or wages, for this year's months. */
  amount(yearly: number, risesWith: "prices" | "wages"): number;
  /** What a dollar invested grows to over half the year's months. */
  halfYearGrowth: number;
}

/** Every year of a projection, from the opening year to the year of the last death. */
export function projectionYears(
  profile: HouseholdProfile,
  scenario: Scenario,
): ProjectionYear[] {
  const { balanceDate } = profile;
  const retirementDates = retirementDatesOf(balanceDate, scenario);
  const firstRetirementDate = Math.min(
    retirementDates.first,
    retirementDates.second,
  );
  const lastDeathYear = lastDeathYearOf(profile, scenario);
  const years: ProjectionYear[] = [];
  for (let year = openingYearOf(balanceDate); year <= lastDeathYear; year++)
    years.push({
      year,
      inCareerJob: eachPartner((partner) => year < retirementDates[partner]),
      retirementStarted: year >= firstRetirementDate,
      ...growthIn(balanceDate, scenario.assumptions, year),
    });
  return years;
}

/** Each person's retirement date, as its year: the first year without career pay. */
function retirementDatesOf(
  balanceDate: YearMonth,
  { people }: Scenario,
): PerPartner<number> {
  // Someone already retired has no planned retirement year: their career pay ended before the balance date.
  return eachPartner(
    (partner) => people[partner].plannedRetirementYear ?? balanceDate.year,
  );
}

function lastDeathYearOf(
  { people }: HouseholdProfile,
  { assumptions }: Scenario,
): number {
  // Each person dies on 31 December of the year they reach their death age.
  return Math.max(
    ...partners.map(
      (partner) => people[partner].born.year + assumptions.deathAges[partner],
    ),
  );
}

/** How prices, wages and investments grow in a year. */
function growthIn(
  balanceDate: YearMonth,
  { inflation, wageGrowth, investmentReturn }: Assumptions,
  year: number,
): Pick<ProjectionYear, "priceIndex" | "amount" | "halfYearGrowth"> {
  const months = projectionYearMonths(balanceDate, year);
  const yearsSinceBalanceDateYear = year - balanceDate.year;
  const risen = {
    prices: (1 + inflation) ** yearsSinceBalanceDateYear,
    wages: (1 + wageGrowth) ** yearsSinceBalanceDateYear,
  };
  return {
    priceIndex: risen.prices,
    amount: (yearly, risesWith) => (yearly * risen[risesWith] * months) / 12,
    // The investment return compounds over the year's months.
    halfYearGrowth: (1 + investmentReturn) ** (months / 24),
  };
}
