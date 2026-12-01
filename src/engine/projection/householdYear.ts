import {
  eachPartner,
  type HouseholdProfile,
  type PerPartner,
} from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario";
import {
  investmentsYear,
  type AccountYear,
  type Investments,
} from "@/engine/projection/investments";
import { careerPay } from "@/engine/projection/person";
import type { ProjectionYear } from "@/engine/projection/projectionYear";
import { householdSpending } from "@/engine/projection/spending";

/** The household's pay, spending and accounts in a projection year, in future dollars. */
export interface HouseholdYear extends Pick<
  ProjectionYear,
  "year" | "retirementStarted" | "priceIndex"
> {
  people: PerPartner<PersonYear>;
  /** The household's living spending: spending while working, or retirement spending. */
  spending: number;
  /** The part of the year's shortfall the investments couldn't pay. */
  shortfallLeft: number;
}

/** A person's pay and accounts in a projection year. */
export interface PersonYear {
  /** Career pay. */
  pay: number;
  rrsp: AccountYear;
  tfsa: AccountYear;
  nonRegistered: AccountYear;
}

/**
 * Projects the household's money through a projection year: the household year, and the investments at the year's
 * end.
 */
export function projectYear(
  profile: HouseholdProfile,
  scenario: Scenario,
  projectionYear: ProjectionYear,
  investments: Investments,
): { householdYear: HouseholdYear; endInvestments: Investments } {
  const pay = eachPartner((partner) =>
    careerPay(profile, partner, projectionYear),
  );
  const spending = householdSpending(profile, scenario, projectionYear);
  const netCash = pay.first + pay.second - spending;
  const { accountYears, shortfallLeft, endInvestments } = investmentsYear(
    investments,
    netCash,
    pay,
    projectionYear,
  );
  const householdYear = {
    year: projectionYear.year,
    retirementStarted: projectionYear.retirementStarted,
    priceIndex: projectionYear.priceIndex,
    people: eachPartner((partner) => ({
      pay: pay[partner],
      ...accountYears[partner],
    })),
    spending,
    shortfallLeft,
  };
  return { householdYear, endInvestments };
}
