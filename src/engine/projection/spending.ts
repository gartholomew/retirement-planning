import type { HouseholdProfile } from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** The household's living spending: spending while working, then retirement spending from the first retirement date. */
export function householdSpending(
  { spendingWhileWorking }: HouseholdProfile,
  { levers: { retirementSpending } }: Scenario,
  { retirementStarted, priceIndex, months }: ProjectionYear,
): number {
  const yearlySpendingInTodaysDollars = retirementStarted
    ? retirementSpending
    : spendingWhileWorking;
  const yearlySpending = yearlySpendingInTodaysDollars * priceIndex;
  return (yearlySpending * months) / 12;
}
