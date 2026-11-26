import {
  eachPartner,
  type HouseholdProfile,
  type PerPartner,
  type Scenario,
} from "@/engine/schema";
import {
  investmentsYear,
  type AccountYear,
  type Investments,
} from "@/engine/projection/investments";
import { careerPay } from "@/engine/projection/person";
import type { ProjectionYear } from "@/engine/projection/projectionYear";
import { householdSpending } from "@/engine/projection/spending";

/** A projection year's amounts, in future dollars. */
export interface YearRow {
  year: number;
  /** Whether the year is the first retirement date's year or later. */
  retirementStarted: boolean;
  /** This year's prices as a multiple of the balance date's year's. Dividing an amount by it gives today's dollars. */
  priceIndex: number;
  people: PerPartner<PersonYear>;
  /** The household's living spending: spending while working, or retirement spending. */
  spending: number;
  /** The part of the year's shortfall the investments couldn't pay. */
  shortfallLeft: number;
}

export interface PersonYear {
  /** Career pay. */
  pay: number;
  rrsp: AccountYear;
  tfsa: AccountYear;
  nonRegistered: AccountYear;
}

/** A projection year's row, and what the investments hold at its end. */
export function yearRow(
  profile: HouseholdProfile,
  scenario: Scenario,
  thisYear: ProjectionYear,
  investments: Investments,
): { row: YearRow; endInvestments: Investments } {
  const pay = eachPartner((partner) => careerPay(profile, partner, thisYear));
  const spending = householdSpending(profile, scenario, thisYear);
  const netCash = pay.first + pay.second - spending;
  const { accountYears, shortfallLeft, endInvestments } = investmentsYear(
    investments,
    netCash,
    pay,
    thisYear,
  );
  const row = {
    year: thisYear.year,
    retirementStarted: thisYear.retirementStarted,
    priceIndex: thisYear.priceIndex,
    people: eachPartner((partner) => ({
      pay: pay[partner],
      ...accountYears[partner],
    })),
    spending,
    shortfallLeft,
  };
  return { row, endInvestments };
}
