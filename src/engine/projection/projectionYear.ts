import { openingYearOf, type YearMonth } from "@/engine/dates";
import {
  eachPartner,
  type HouseholdProfile,
  type PartnerKey,
  type PerPartner,
} from "@/engine/householdProfile";
import {
  rrspContributionRoomFromEarnedIncome,
  type ContributionRoomByAccount,
} from "@/engine/projection/contributionRoom";
import { careerPay } from "@/engine/projection/person";
import { rrifConversionYear, rrifMinimum } from "@/engine/projection/rrif";
import { ruleBook, type RuleBook } from "@/engine/rules";
import {
  deathsOf,
  retirementDatesOf,
  type Assumptions,
  type Scenario,
} from "@/engine/scenario";

/**
 * What a projection year is like before any money moves: who is in their career job, how prices, wages and investments
 * grow, the contribution room the year adds, who has a RRIF, and how to work out each RRIF minimum.
 */
export interface ProjectionYear {
  year: number;
  /** Whether the year is before each person's retirement date. */
  inCareerJob: PerPartner<boolean>;
  /** Whether the year is the first retirement date's year or later. */
  hasRetirementStarted: boolean;
  /** This year's prices as a multiple of the balance date's year's. Dividing an amount by it gives today's dollars. */
  priceIndex: number;
  /** A yearly amount as it was in the balance date's year, risen with prices or wages, for this year's months. */
  amount(yearly: number, risesWith: "prices" | "wages"): number;
  /** What a dollar invested grows to over half the year's months. */
  halfYearGrowth: number;
  /**
   * What 1 January adds to each person's contribution room, not counting the year before's TFSA withdrawals. $0 in the
   * balance date's year: the contribution room left at the balance date already includes it.
   */
  contributionRoomAdded: PerPartner<ContributionRoomByAccount>;
  /** Whether each person's RRSP has become a RRIF. */
  rrifConversionDoneByPerson: PerPartner<boolean>;
  /**
   * A person's RRIF minimum, from what their RRIF holds as the projection year starts. $0 until the year after the RRIF
   * conversion.
   */
  rrifMinimum(partnerKey: PartnerKey, startBalance: number): number;
}

/** Every year of a projection, from the opening year to the year of the last death. */
export function projectionYears(
  profile: HouseholdProfile,
  scenario: Scenario,
): ProjectionYear[] {
  const { inflation, wageGrowth } = scenario.assumptions;
  // TODO(https://github.com/gartholomew/retirement-planning/issues/84): shortcut: builds a rule book for every
  // projection, so each projection works out its years' figures again; reuse one for each inflation and wage path.
  const rules = ruleBook({
    inflation: () => inflation,
    wageGrowth: () => wageGrowth,
  });
  const { lastDeathYear } = deathsOf(profile, scenario);
  const years: ProjectionYear[] = [];
  for (
    let year = openingYearOf(profile.balanceDate);
    year <= lastDeathYear;
    year++
  )
    years.push(projectionYearIn(year, profile, scenario, rules));
  return years;
}

function projectionYearIn(
  year: number,
  profile: HouseholdProfile,
  scenario: Scenario,
  rules: RuleBook,
): ProjectionYear {
  const { balanceDate, people } = profile;
  const months = projectionYearMonths(balanceDate, year);
  const retirementDates = retirementDatesOf(scenario);
  const conversionYearByPerson = eachPartner((partnerKey) =>
    rrifConversionYear(
      people[partnerKey].born,
      retirementDates.yearByPerson[partnerKey],
    ),
  );
  return {
    year,
    inCareerJob: inCareerJobByPerson(year, scenario),
    hasRetirementStarted: retirementDates.hasRetirementStartedIn(year),
    ...growthIn({ year, months }, balanceDate, scenario.assumptions),
    contributionRoomAdded: contributionRoomAddedIn(
      year,
      profile,
      scenario,
      rules,
    ),
    rrifConversionDoneByPerson: eachPartner(
      (partnerKey) => year >= conversionYearByPerson[partnerKey],
    ),
    rrifMinimum: (partnerKey, startBalance) =>
      rrifMinimum({
        startBalance,
        year,
        months,
        born: people[partnerKey].born,
        conversionYear: conversionYearByPerson[partnerKey],
        rrifFactor: rules.rrifFactorIn(year),
      }),
  };
}

const inCareerJobByPerson = (year: number, scenario: Scenario) =>
  eachPartner(
    (partnerKey) => !retirementDatesOf(scenario).isRetiredIn(partnerKey, year),
  );

// TODO(https://github.com/gartholomew/retirement-planning/issues/82): shortcut: counts only career pay as earned
// income; count part-time pay too.
function contributionRoomAddedIn(
  year: number,
  profile: HouseholdProfile,
  scenario: Scenario,
  rules: RuleBook,
): PerPartner<ContributionRoomByAccount> {
  if (year === profile.balanceDate.year)
    return eachPartner(() => ({ rrsp: 0, tfsa: 0 }));
  // All 12 months of the year before count, even when the projection starts partway through it.
  const yearBefore = {
    inCareerJob: inCareerJobByPerson(year - 1, scenario),
    ...growthIn(
      { year: year - 1, months: 12 },
      profile.balanceDate,
      scenario.assumptions,
    ),
  };
  return eachPartner((partnerKey) => ({
    rrsp: rrspContributionRoomFromEarnedIncome(
      careerPay(profile, partnerKey, yearBefore),
      rules.rrspDollarLimitIn(year),
    ),
    tfsa: rules.tfsaDollarLimitIn(year),
  }));
}

/** How prices, wages and investments grow in a year, over this many of its months. */
function growthIn(
  { year, months }: { year: number; months: number },
  balanceDate: YearMonth,
  { inflation, wageGrowth, investmentReturn }: Assumptions,
): Pick<ProjectionYear, "priceIndex" | "amount" | "halfYearGrowth"> {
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

/** The months in a projection year: those after the balance date's month in the opening year, and 12 in later years. */
const projectionYearMonths = (balanceDate: YearMonth, year: number) =>
  year === balanceDate.year ? 12 - balanceDate.month : 12;
