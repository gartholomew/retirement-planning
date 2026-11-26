import {
  eachPartner,
  partners,
  type HouseholdProfile,
  type PerPartner,
  type Scenario,
} from "@/engine/schema";
import {
  accountYear,
  eachAccount,
  endBalances,
  type AccountYear,
  type PerAccount,
} from "@/engine/projection/investments/accounts";
import {
  contributionsFor,
  withdrawalsFor,
} from "@/engine/projection/investments/investments";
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
  let balances = eachPartner((partner) =>
    eachAccount((kind) => people[partner][kind].balance),
  );
  for (const thisYear of projectionYears(
    balanceDate,
    scenario.assumptions,
    lastDeathYear,
  )) {
    const { row, shortfallLeft } = yearRow(
      profile,
      scenario,
      retirementDates,
      thisYear,
      balances,
    );
    years.push(row);
    if (shortfallLeft > 0) yearMoneyRunsOut ??= thisYear.year;
    balances = endBalances(row.people);
  }
  return {
    years,
    yearMoneyRunsOut,
    lowestPoint: lowestPoint(years, firstRetirementDate(retirementDates)),
    whatsLeft: whatsLeft(balances, years),
  };
}

/** A projection year's row, and how much of its shortfall the investments can't pay. */
function yearRow(
  profile: HouseholdProfile,
  scenario: Scenario,
  retirementDates: PerPartner<number>,
  thisYear: ProjectionYear,
  balances: PerPartner<PerAccount<number>>,
): { row: YearRow; shortfallLeft: number } {
  const pay = eachPartner((partner) =>
    careerPay(profile.people[partner], retirementDates[partner], thisYear),
  );
  const spending = householdSpending(
    profile,
    scenario,
    retirementDates,
    thisYear,
  );
  const surplus = pay.first + pay.second - spending;
  const contributions = contributionsFor(surplus, pay);
  const { withdrawals, shortfallLeft } = withdrawalsFor(
    Math.max(-surplus, 0),
    balances,
    thisYear.growth.toMidYear,
  );
  const row = {
    year: thisYear.year,
    priceIndex: thisYear.priceIndex,
    people: eachPartner((partner) => ({
      pay: pay[partner],
      ...eachAccount((kind) =>
        accountYear(
          balances[partner][kind],
          contributions[partner][kind],
          withdrawals[partner][kind],
          thisYear.growth,
        ),
      ),
    })),
    spending,
  };
  return { row, shortfallLeft };
}
