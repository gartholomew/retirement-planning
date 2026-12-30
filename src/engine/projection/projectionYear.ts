import {
  openingYearOf,
  projectionYearMonths,
  type YearMonth,
} from "@/engine/dates";
import {
  eachPartner,
  type HouseholdProfile,
  type PerPartner,
} from "@/engine/householdProfile";
import { payOf } from "@/engine/projection/pay";
import { ruleBook, type RuleBook } from "@/engine/ruleBook";
import { deathsOf, retirementDatesOf, type Scenario } from "@/engine/scenario";

/**
 * What a projection year is like before any money moves through the accounts: its months, each person's pay, whether
 * retirement has started, how prices and investments grow, who owns the accounts, and the rule book.
 */
export interface ProjectionYear {
  year: number;
  /** How many months the year covers: 12, or fewer in the opening year. */
  months: number;
  /** False only in an opening year that starts after 1 January. */
  doesStartOn1January: boolean;
  /** Each person's pay over the year's months, in future dollars. */
  pay: PerPartner<number>;
  /** Whether the year is the first retirement date's year or later. */
  hasRetirementStarted: boolean;
  /**
   * The projection year's prices as a multiple of the balance date's year's. Multiplying an amount in today's dollars by
   * the price index gives future dollars, and dividing an amount in future dollars by the price index gives today's
   * dollars.
   */
  priceIndex: number;
  /** What a dollar invested grows to over half the year's months. */
  halfYearGrowth: number;
  accountOwnerByPerson: PerPartner<AccountOwner>;
  ruleBook: RuleBook;
}

/** What the rules of a person's accounts need to know about that person in a projection year. */
export interface AccountOwner {
  born: YearMonth;
  /** null for someone already retired at the balance date. */
  retirementYear: number | null;
  /** Their pay for January to December of the year before, in future dollars. */
  payYearBefore: number;
}

/** Every year of a projection, from the opening year to the year of the last death. */
export function projectionYears(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
): ProjectionYear[] {
  const { inflation, wageGrowth } = scenario.assumptions;
  // TODO(https://github.com/gartholomew/retirement-planning/issues/84): shortcut: builds a rule book for every
  // projection, so each projection works out its years' figures again; reuse one for each inflation and wage path.
  const scenarioRuleBook = ruleBook({
    inflation: () => inflation,
    wageGrowth: () => wageGrowth,
  });
  const { lastDeathYear } = deathsOf(householdProfile, scenario);
  const years: ProjectionYear[] = [];
  for (
    let year = openingYearOf(householdProfile.balanceDate);
    year <= lastDeathYear;
    year++
  )
    years.push(
      projectionYearIn(year, householdProfile, scenario, scenarioRuleBook),
    );
  return years;
}

function projectionYearIn(
  year: number,
  householdProfile: HouseholdProfile,
  scenario: Scenario,
  scenarioRuleBook: RuleBook,
): ProjectionYear {
  const { balanceDate, people } = householdProfile;
  const { inflation, investmentReturn } = scenario.assumptions;
  const months = projectionYearMonths(balanceDate, year);
  const { calendarYearPayIn, projectionYearPayIn } = payOf(
    householdProfile,
    scenario,
  );
  const retirementDates = retirementDatesOf(scenario);
  const payYearBefore = calendarYearPayIn(year - 1);
  return {
    year,
    months,
    doesStartOn1January: months === 12,
    pay: projectionYearPayIn(year),
    hasRetirementStarted: retirementDates.hasRetirementStartedIn(year),
    priceIndex: (1 + inflation) ** (year - balanceDate.year),
    // The investment return compounds over the year's months.
    halfYearGrowth: (1 + investmentReturn) ** (months / 24),
    accountOwnerByPerson: eachPartner((partnerKey) => ({
      born: people[partnerKey].born,
      retirementYear: retirementDates.yearByPerson[partnerKey],
      payYearBefore: payYearBefore[partnerKey],
    })),
    ruleBook: scenarioRuleBook,
  };
}
