import { yearlyAmountOverMonths } from "@/engine/dates";
import type { HouseholdProfile } from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario";

/** The household's living spending: spending while working, then retirement spending from the first retirement date. */
export function householdSpending(
  { spendingWhileWorking }: HouseholdProfile,
  { levers: { retirementSpending } }: Scenario,
  {
    hasRetirementStarted,
    priceIndex,
    months,
  }: { hasRetirementStarted: boolean; priceIndex: number; months: number },
): number {
  const yearlySpendingInTodaysDollars = hasRetirementStarted
    ? retirementSpending
    : spendingWhileWorking;
  const yearlySpending = yearlySpendingInTodaysDollars * priceIndex;
  return yearlyAmountOverMonths(yearlySpending, months);
}
