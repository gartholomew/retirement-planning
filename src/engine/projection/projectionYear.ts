import { openingYearOf, projectionYearMonths } from "@/engine/dates";
import {
  eachPartner,
  type HouseholdProfile,
  type PartnerKey,
  type PerPartner,
} from "@/engine/householdProfile";
import {
  rrspContributionRoomFromPay,
  type ContributionRoomByAccount,
} from "@/engine/projection/contributionRoom";
import { payOf } from "@/engine/projection/pay";
import { rrifConversionYear, rrifMinimum } from "@/engine/projection/rrif";
import { ruleBook, type RuleBook } from "@/engine/rules";
import { deathsOf, retirementDatesOf, type Scenario } from "@/engine/scenario";

/**
 * What a projection year is like before any money moves through the accounts: its months, each person's pay, whether
 * retirement has started, how prices and investments grow, the contribution room the year adds, who has a RRIF, and how
 * to work out each RRIF minimum.
 */
export interface ProjectionYear {
  year: number;
  /** How many months the year covers: 12, or fewer in the opening year. */
  months: number;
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
  const { inflation, investmentReturn } = scenario.assumptions;
  const months = projectionYearMonths(balanceDate, year);
  const { calendarYearPayIn, projectionYearPayIn } = payOf(profile, scenario);
  const retirementDates = retirementDatesOf(scenario);
  const conversionYearByPerson = eachPartner((partnerKey) =>
    rrifConversionYear(
      people[partnerKey].born,
      retirementDates.yearByPerson[partnerKey],
    ),
  );
  return {
    year,
    months,
    pay: projectionYearPayIn(year),
    hasRetirementStarted: retirementDates.hasRetirementStartedIn(year),
    priceIndex: (1 + inflation) ** (year - balanceDate.year),
    // The investment return compounds over the year's months.
    halfYearGrowth: (1 + investmentReturn) ** (months / 24),
    contributionRoomAdded:
      year === balanceDate.year
        ? eachPartner(() => ({ rrsp: 0, tfsa: 0 }))
        : contributionRoomAddedIn(year, calendarYearPayIn(year - 1), rules),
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

function contributionRoomAddedIn(
  year: number,
  payYearBefore: PerPartner<number>,
  rules: RuleBook,
): PerPartner<ContributionRoomByAccount> {
  return eachPartner((partnerKey) => ({
    rrsp: rrspContributionRoomFromPay(
      payYearBefore[partnerKey],
      rules.rrspDollarLimitIn(year),
    ),
    tfsa: rules.tfsaDollarLimitIn(year),
  }));
}
