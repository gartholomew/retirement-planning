import type { HouseholdProfile, PerPartner, Scenario } from "@/engine/schema";
import { firstRetirementDate } from "@/engine/projection/person";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** The household's living spending: spending while working, then retirement spending from the first retirement date. */
export function householdSpending(
  { spendingWhileWorking }: HouseholdProfile,
  { retirementSpending }: Scenario,
  retirementDates: PerPartner<number>,
  thisYear: ProjectionYear,
): number {
  const spendingInTodaysDollars =
    thisYear.year < firstRetirementDate(retirementDates)
      ? spendingWhileWorking
      : retirementSpending;
  return thisYear.amount(spendingInTodaysDollars, "prices");
}
