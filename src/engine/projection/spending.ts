import type { HouseholdProfile } from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** The household's living spending: spending while working, then retirement spending from the first retirement date. */
export function householdSpending(
  { spendingWhileWorking }: HouseholdProfile,
  { levers: { retirementSpending } }: Scenario,
  projectionYear: ProjectionYear,
): number {
  const spendingInTodaysDollars = projectionYear.hasRetirementStarted
    ? retirementSpending
    : spendingWhileWorking;
  return projectionYear.amount(spendingInTodaysDollars, "prices");
}
