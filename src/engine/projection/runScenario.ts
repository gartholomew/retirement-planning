import {
  eachPartner,
  partners,
  type HouseholdProfile,
  type PerPartner,
  type Scenario,
} from "@/engine/schema";
import {
  investmentsYear,
  openingInvestments,
  type AccountYear,
  type Investments,
} from "@/engine/projection/investments";
import { lowestPoint, whatsLeft } from "@/engine/projection/outcomes";
import {
  careerPay,
  firstRetirementDate,
  retirementDatesOf,
} from "@/engine/projection/person";
import {
  projectionYears,
  type ProjectionYear,
} from "@/engine/projection/projectionYear";
import { householdSpending } from "@/engine/projection/spending";

/** A scenario projected year by year, and what it comes to. */
export interface Projection {
  years: YearRow[];
  /**
   * The first year with a shortfall bigger than the investments hold. null when the money lasts: the investments
   * never reach $0 before the last death.
   */
  yearMoneyRunsOut: number | null;
  /**
   * The smallest the investments are, in today's dollars, at the end of a year from the first retirement date's to
   * the last death's. null when there's no such year, as when the last death comes before the first retirement date.
   */
  lowestPoint: { amount: number; year: number } | null;
  /** The investments at the last death, in today's dollars, and the part of them in RRSPs and RRIFs. */
  whatsLeft: { amount: number; rrsp: number };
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
  rrsp: AccountYear;
  tfsa: AccountYear;
  nonRegistered: AccountYear;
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
  const years: YearRow[] = [];
  let yearMoneyRunsOut: number | null = null;
  let investments = openingInvestments(profile);
  for (const thisYear of projectionYears(
    balanceDate,
    scenario.assumptions,
    lastDeathYear,
  )) {
    const { row, shortfallLeft, endInvestments } = yearRow(
      profile,
      scenario,
      retirementDates,
      thisYear,
      investments,
    );
    years.push(row);
    if (shortfallLeft > 0) yearMoneyRunsOut ??= thisYear.year;
    investments = endInvestments;
  }
  return {
    years,
    yearMoneyRunsOut,
    lowestPoint: lowestPoint(years, firstRetirementDate(retirementDates)),
    whatsLeft: whatsLeft(investments, years),
  };
}

/** A projection year's row, how much of its shortfall the investments can't pay, and what they hold at its end. */
function yearRow(
  profile: HouseholdProfile,
  scenario: Scenario,
  retirementDates: PerPartner<number>,
  thisYear: ProjectionYear,
  investments: Investments,
): { row: YearRow; shortfallLeft: number; endInvestments: Investments } {
  const pay = eachPartner((partner) =>
    careerPay(profile.people[partner], retirementDates[partner], thisYear),
  );
  const spending = householdSpending(
    profile,
    scenario,
    retirementDates,
    thisYear,
  );
  const netCash = pay.first + pay.second - spending;
  const { accountYears, shortfallLeft, endInvestments } = investmentsYear(
    investments,
    netCash,
    pay,
    thisYear,
  );
  const row = {
    year: thisYear.year,
    priceIndex: thisYear.priceIndex,
    people: eachPartner((partner) => ({
      pay: pay[partner],
      ...accountYears[partner],
    })),
    spending,
  };
  return { row, shortfallLeft, endInvestments };
}
