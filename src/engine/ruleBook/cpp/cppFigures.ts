import { cppContributionRates } from "@/engine/ruleBook/cpp/publishedContributionRates";
import { ympes } from "@/engine/ruleBook/cpp/publishedYmpes";
import { latestPublishedYearlyFigureIn } from "@/engine/ruleBook/yearlyFigures";
import { roundDown } from "@/engine/ruleBook/rounding";
import {
  lastPublishedTaxYearOf,
  wageIndexedYearlyFigureIn,
  type WageGrowth,
} from "@/engine/ruleBook/yearlyFigures";

/** The figures that decide how much of a year's earnings each part of a CPP pension counts. */
export interface CppFigures {
  /** The most earnings the base part and the first additional part count. */
  ympe: number;
  /** The second additional part counts earnings from the YMPE up to this. The same as the YMPE before 2024. */
  yampe: number;
  /** A year with no more earnings than this counts as zero. */
  basicExemption: number;
  /** The share of the year's earnings up to the YMPE that the first additional part counts. */
  firstAdditionalPartPhaseInRate: number;
}

/** The last tax year whose CPP figures are all published. Every one that grows comes from the YMPE. */
export const lastPublishedTaxYearOfCppFigures = lastPublishedTaxYearOf(ympes);

/** The CPP figures for any year from 1966. */
export function cppFiguresIn(year: number, wageGrowth: WageGrowth): CppFigures {
  const ympe = ympeIn(year, wageGrowth);
  return {
    ympe,
    yampe: roundDown(ympe * yampeToYmpeRatioIn(year), 100),
    basicExemption: basicExemptionIn(year, ympe),
    firstAdditionalPartPhaseInRate: firstAdditionalPartPhaseInRateIn(year),
  };
}

/** The CPP contribution rates for any year from 2026. They hold until the law changes them. */
export const cppContributionRatesIn = (year: number) =>
  latestPublishedYearlyFigureIn(cppContributionRates, year);

// CPP Act s.2(1) "Maximum Pensionable Earnings Average", for a pension that starts after 1998: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-2.html
export const mpeaIn = (year: number, wageGrowth: WageGrowth) =>
  [year - 4, year - 3, year - 2, year - 1, year]
    .map((ympeYear) => ympeIn(ympeYear, wageGrowth))
    .reduce((total, ympe) => total + ympe) / 5;

// CPP Act s.18, 2026: the year before's unrounded YMPE times the growth in average wages, rounded down to $100, and
// never below the year before's: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-18.html
const ympeIn = (year: number, wageGrowth: WageGrowth) =>
  wageIndexedYearlyFigureIn(ympes, year, {
    wageGrowth,
    // A year's YMPE follows average wages in the 12 months to 30 June of the year before.
    wageGrowthLagInYears: 1,
    round: (unroundedYmpe) => roundDown(unroundedYmpe, 100),
  });

// CPP Act s.18.1, 2024 on: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-18.1.html
function yampeToYmpeRatioIn(year: number) {
  if (year < 2024) return 1;
  return year === 2024 ? 1.07 : 1.14;
}

// CPP Act s.20, 2026: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-20.html
// CRA's table gives $100 more than today's s.20 does for 1966 to 1974: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
function basicExemptionIn(year: number, ympe: number) {
  if (year > 1997) return 3_500;
  const tenPercentOfYmpe = roundDown(ympe * 0.1, 100);
  return year < 1975 ? tenPercentOfYmpe + 100 : tenPercentOfYmpe;
}

// CPP Act s.51(1.1), 2019 to 2022: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-51.html
// The first additional part starts in 2019, s.49.1: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-49.1.html
function firstAdditionalPartPhaseInRateIn(year: number) {
  if (year < 2019) return 0;
  return firstAdditionalPartPhaseInRates.get(year) ?? 1;
}

const firstAdditionalPartPhaseInRates = new Map([
  [2019, 0.15],
  [2020, 0.3],
  [2021, 0.5],
  [2022, 0.75],
]);
