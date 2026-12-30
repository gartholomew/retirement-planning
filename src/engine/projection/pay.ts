import { yearlyAmountOverMonths, projectionYearMonths } from "@/engine/dates";
import { eachPartner, type HouseholdProfile } from "@/engine/householdProfile";
import { retirementDatesOf, type Scenario } from "@/engine/scenario";

/**
 * Each person's pay in any year, in future dollars. Before the balance date's year, pay is lower by each year's wage
 * growth.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/82): shortcut: counts only career pay, so part-time
// pay is left out of cash income and adds no RRSP contribution room, whether it comes after a retirement date or goes to
// someone already retired; add each person's part-time pay.
// TODO(https://github.com/gartholomew/retirement-planning/issues/77): shortcut: treats both people as alive until the
// last death, so whoever dies first keeps any career pay they'd have had; end a person's pay at their death.
export function payOf(
  { people, balanceDate }: HouseholdProfile,
  scenario: Scenario,
) {
  const { isRetiredIn } = retirementDatesOf(scenario);
  const { wageGrowth } = scenario.assumptions;

  /** Pay for January to December, even in a year the projection starts partway through. */
  const calendarYearPayIn = (year: number) => {
    const yearsOfWageGrowth = year - balanceDate.year;
    return eachPartner((partnerKey) =>
      isRetiredIn(partnerKey, year)
        ? 0
        : people[partnerKey].pay * (1 + wageGrowth) ** yearsOfWageGrowth,
    );
  };

  /** Pay for the months the projection year covers. */
  const projectionYearPayIn = (year: number) => {
    const calendarYearPay = calendarYearPayIn(year);
    const months = projectionYearMonths(balanceDate, year);
    return eachPartner((partnerKey) =>
      yearlyAmountOverMonths(calendarYearPay[partnerKey], months),
    );
  };

  return { calendarYearPayIn, projectionYearPayIn };
}
