import type { HouseholdProfile } from "@/engine/householdProfile";
import {
  openingInvestments,
  projectInvestments,
} from "@/engine/projection/investments";
import { scenarioYears } from "@/engine/projection/scenarioYear";
import type { Scenario } from "@/engine/scenario";

/**
 * Projects the investments through every scenario year with $0 of tax and payroll deductions.
 *
 * This is an atypical seam: a test normally calls the interface the app uses, with no helper of its own. Here that
 * interface is `runScenario`, which also pays payroll deductions, so the amounts a test of the accounts expects would
 * change with the tax rules too. The helper calls `projectInvestments`, the investments module's own interface, and
 * adds only what `runScenario` does between years: each year starts from the investments at the end of the year before.
 */
export function projectInvestmentsWithoutTax(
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
