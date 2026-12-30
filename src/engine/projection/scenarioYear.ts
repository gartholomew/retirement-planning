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
import { householdSpending } from "@/engine/projection/spending";
import { ruleBook, type RuleBook } from "@/engine/ruleBook";
import { deathsOf, retirementDatesOf, type Scenario } from "@/engine/scenario";

/**
 * All that a scenario, applied to its household profile, sets for a year before any money moves through the accounts:
 * the balance date, the year's months, each person's cash income, the household's costs, how prices and investments
 * grow, what the rules of each person's accounts need to know about them, and the rule book.
 */
export interface ScenarioYear {
  /** The household profile's, the same in every projection year. */
  balanceDate: YearMonth;
  year: number;
  /** How many months the year covers: 12, or fewer in the opening year. */
  months: number;
  /** False only in an opening year that starts after 1 January. */
  doesStartOn1January: boolean;
  /** Each person's cash income over the year's months, in future dollars. */
  cashIncome: PerPartner<CashIncome>;
  /** The household's costs over the year's months, in future dollars. */
  costs: Costs;
  /**
   * The projection year's prices as a multiple of the balance date's year's. Multiplying an amount in today's dollars by
   * the price index gives future dollars, and dividing an amount in future dollars by the price index gives today's
   * dollars.
   */
  priceIndex: number;
  /** What a dollar invested grows to over half the year's months. */
  halfYearGrowth: number;
  accountOwners: PerPartner<AccountOwner>;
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

/** Every scenario year, from the opening year to the year of the last death. */
export function scenarioYears(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
): ScenarioYear[] {
  const { inflation, wageGrowth } = scenario.assumptions;
  // TODO(https://github.com/gartholomew/retirement-planning/issues/84): shortcut: builds a rule book for every
  // projection, so each projection works out its years' figures again; reuse one for each inflation and wage path.
  const scenarioRuleBook = ruleBook({
    inflation: () => inflation,
    wageGrowth: () => wageGrowth,
  });
  const { lastDeathYear } = deathsOf(householdProfile, scenario);
  const years: ScenarioYear[] = [];
  for (
    let year = openingYearOf(householdProfile.balanceDate);
    year <= lastDeathYear;
    year++
  )
    years.push(
      scenarioYearFor(year, householdProfile, scenario, scenarioRuleBook),
    );
  return years;
}

/** A person's cash income in a year, by kind. */
type CashIncome = Record<"pay", number>;

/** The household's costs in a year, by kind. */
type Costs = Record<"spending", number>;

function scenarioYearFor(
  year: number,
  householdProfile: HouseholdProfile,
  scenario: Scenario,
  scenarioRuleBook: RuleBook,
): ScenarioYear {
  const { balanceDate, people } = householdProfile;
  const { inflation, investmentReturn } = scenario.assumptions;
  const months = projectionYearMonths(balanceDate, year);
  const priceIndex = (1 + inflation) ** (year - balanceDate.year);
  const retirementDates = retirementDatesOf(scenario);
  const payYearBefore = payOf(householdProfile, scenario).calendarYearPayIn(
    year - 1,
  );
  return {
    balanceDate,
    year,
    months,
    doesStartOn1January: months === 12,
    cashIncome: cashIncomeIn(year, householdProfile, scenario),
    costs: costsIn({ year, months, priceIndex }, householdProfile, scenario),
    priceIndex,
    // The investment return compounds over the year's months.
    halfYearGrowth: (1 + investmentReturn) ** (months / 24),
    accountOwners: eachPartner((partnerKey) => ({
      born: people[partnerKey].born,
      retirementYear: retirementDates.yearByPerson[partnerKey],
      payYearBefore: payYearBefore[partnerKey],
    })),
    ruleBook: scenarioRuleBook,
  };
}

// TODO(https://github.com/gartholomew/retirement-planning/issues/74): shortcut: counts no CPP, so each person's
// earnings record and CPP start age are ignored; add each person's CPP pension to their cash income.
// TODO(https://github.com/gartholomew/retirement-planning/issues/76): shortcut: counts no OAS, so each person's years
// lived outside Canada and OAS start age are ignored; add each person's OAS to their cash income.
// TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: counts no equity payout, so the
// scenario's payout and the employer shares' purchase year are ignored; add the payout, in its year, to the cash
// income of the person who holds the shares.
function cashIncomeIn(
  year: number,
  householdProfile: HouseholdProfile,
  scenario: Scenario,
): PerPartner<CashIncome> {
  const pay = payOf(householdProfile, scenario).projectionYearPayIn(year);
  return eachPartner((partnerKey) => ({ pay: pay[partnerKey] }));
}

// TODO(https://github.com/gartholomew/retirement-planning/issues/77): shortcut: treats both people as alive until
// the last death, so survivor spending is ignored; use survivor spending after the first death.
// TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: counts no mortgage payments, so the
// mortgage and its renewal rate are ignored; add the year's payments to the costs.
// TODO(https://github.com/gartholomew/retirement-planning/issues/80): shortcut: counts no prepayments, so they and
// the prepayment privilege are ignored; add the year's prepayment to the costs, up to what the privilege allows that
// year.
// TODO(https://github.com/gartholomew/retirement-planning/issues/83): shortcut: counts no one-time costs, so the
// scenario's one-time costs are ignored; add each one to the costs in its year.
const costsIn = (
  scenarioYear: Pick<ScenarioYear, "year" | "months" | "priceIndex">,
  householdProfile: HouseholdProfile,
  scenario: Scenario,
): Costs => ({
  spending: householdSpending(householdProfile, scenario, scenarioYear),
});
