import type { HouseholdProfile } from "@/engine/householdProfile";
import {
  openingInvestments,
  projectInvestments,
} from "@/engine/projection/investments";
import { scenarioYears } from "@/engine/projection/scenarioYear";
import type { Scenario } from "@/engine/scenario";

/**
 * The investments' part of every projection year, with $0 of tax and payroll deductions.
 *
 * This is an atypical seam: a test normally calls the interface the app uses, with no helper of its own. Here that
 * interface is `runScenario`, which works out payroll deductions itself, so a working person's contributions would
 * depend on the CPP and EI rules. `projectInvestments`, the investments module's own interface, is given the amount of
 * tax and payroll deductions, and the helper gives it $0. The helper adds only the loop over the years: each year
 * starts from the investments at the end of the year before.
 */
export function investmentsYearsWithoutTaxOrPayrollDeductions(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
) {
  let investments = openingInvestments(householdProfile);
  return scenarioYears(householdProfile, scenario).map((scenarioYear) => {
    const investmentsYear = projectInvestments(investments, scenarioYear, 0);
    investments = investmentsYear.endInvestments;
    return investmentsYear;
  });
}
