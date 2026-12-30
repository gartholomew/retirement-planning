import type { PublishedYearlyFigures } from "@/engine/ruleBook/yearlyFigures";

export const maximumInsurableEarnings: PublishedYearlyFigures<number> = new Map(
  [
    // Employment Insurance Act s.4, 2026 and 2027: https://laws-lois.justice.gc.ca/eng/acts/E-5.6/section-4.html
    // From CRA's table: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
    [2026, 68_900],
    [2027, 70_800],
  ],
);

/** The share of insurable earnings an employee outside Quebec pays in each year. */
export const eiPremiumRates: PublishedYearlyFigures<number> = new Map([
  // Employment Insurance Act s.66, 2026 and 2027: https://laws-lois.justice.gc.ca/eng/acts/E-5.6/section-66.html
  // From CRA's table: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
  [2026, 0.0163],
  [2027, 0.0164],
]);
