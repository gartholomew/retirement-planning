import type { PublishedYearlyFigures } from "@/engine/ruleBook/yearlyFigures";

/** The shares of their earnings an employee pays in CPP contributions, one for each part of the pension. */
export interface CppContributionRates {
  /** On earnings from the basic exemption to the YMPE. */
  baseRate: number;
  /** On earnings from the basic exemption to the YMPE, like the base rate. */
  firstAdditionalRate: number;
  /** On earnings from the YMPE to the YAMPE. */
  secondAdditionalRate: number;
}

export const cppContributionRates: PublishedYearlyFigures<CppContributionRates> =
  new Map([
    // CPP Act s.11.1(2) and Schedule 1, the base rate, 2026 and 2027: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-11.1.html
    // CPP Act s.11.2 and Schedule 2, the additional rates, 2026 and 2027: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-11.2.html
    // CRA's table shows the base and first additional rates added together: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
    // CRA's table of second additional rates: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html
    [
      2026,
      {
        baseRate: 0.0495,
        firstAdditionalRate: 0.01,
        secondAdditionalRate: 0.04,
      },
    ],
    [
      2027,
      {
        baseRate: 0.0475,
        firstAdditionalRate: 0.01,
        secondAdditionalRate: 0.04,
      },
    ],
  ]);
