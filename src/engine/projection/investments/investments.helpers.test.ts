import type { HouseholdProfile } from "@/engine/householdProfile";
import {
  openingInvestments,
  projectInvestments,
} from "@/engine/projection/investments";
import { scenarioYears } from "@/engine/projection/scenarioYear";
import type { Scenario } from "@/engine/scenario";

/**
 * Every projection year's investments, with $0 of tax and payroll deductions.
 *
 * An atypical seam: tests normally call `runScenario`. It takes payroll deductions off pay, which changes how much is
 * left to contribute.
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
