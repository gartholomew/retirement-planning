import type { HouseholdProfile, Scenario } from "@/engine/schema";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** The household's living spending: spending while working, then retirement spending from the first retirement date. */
export function householdSpending(
  { spendingWhileWorking }: HouseholdProfile,
  { retirementSpending }: Scenario,
  thisYear: ProjectionYear,
): number {
  const spendingInTodaysDollars = thisYear.fromFirstRetirementDate
    ? retirementSpending
    : spendingWhileWorking;
  return thisYear.amount(spendingInTodaysDollars, "prices");
}
