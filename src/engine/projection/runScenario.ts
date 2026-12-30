import type { HouseholdProfile } from "@/engine/householdProfile";
import { deathsOf, retirementDatesOf, type Scenario } from "@/engine/scenario";
import { openingInvestments } from "@/engine/projection/investments";
import {
  lowestPoint,
  whatsLeft,
  yearMoneyRunsOut,
} from "@/engine/projection/outcomes";
import { projectionYears } from "@/engine/projection/projectionYear";
import {
  projectYear,
  type HouseholdYear,
} from "@/engine/projection/householdYear";

/** A scenario projected year by year, and what it comes to. */
export interface Projection {
  years: HouseholdYear[];
  /** The last projection year, or the balance date's year when there are no projection years. */
  lastDeathYear: number;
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

/** Projects a scenario from the end of the balance date's month to the last death. */
// TODO(https://github.com/gartholomew/retirement-planning/issues/84): shortcut: runs every scenario as a plain
// projection, whatever headline it's solved for; solve for the headline.
// TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: projects without tax; work out and pay
// each person's tax every year.
export function runScenario(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
): Projection {
  const years: HouseholdYear[] = [];
  let investments = openingInvestments(householdProfile);
  for (const projectionYear of projectionYears(householdProfile, scenario)) {
    const { householdYear, endInvestments } = projectYear(
      householdProfile,
      scenario,
      projectionYear,
      investments,
    );
    years.push(householdYear);
    investments = endInvestments;
  }
  return {
    years,
    lastDeathYear: deathsOf(householdProfile, scenario).lastDeathYear,
    yearMoneyRunsOut: yearMoneyRunsOut(years),
    lowestPoint: lowestPoint(years, retirementDatesOf(scenario)),
    whatsLeft: whatsLeft(investments, years),
  };
}
