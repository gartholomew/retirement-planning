import { yearlyAmountOverMonths } from "@/engine/dates";
import type { HouseholdProfile } from "@/engine/householdProfile";
import { retirementDatesOf, type Scenario } from "@/engine/scenario";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** The household's living spending: spending while working, then retirement spending from the first retirement date. */
export function householdSpending(
  { spendingWhileWorking }: HouseholdProfile,
  scenario: Scenario,
  {
    year,
    months,
    priceIndex,
  }: Pick<ProjectionYear, "year" | "months" | "priceIndex">,
): number {
  const { hasRetirementStartedIn } = retirementDatesOf(scenario);
  const yearlySpendingInTodaysDollars = hasRetirementStartedIn(year)
    ? scenario.levers.retirementSpending
    : spendingWhileWorking;
  const yearlySpending = yearlySpendingInTodaysDollars * priceIndex;
  return yearlyAmountOverMonths(yearlySpending, months);
}
