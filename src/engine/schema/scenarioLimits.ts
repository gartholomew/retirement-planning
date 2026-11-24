import { payoffMonth } from "@/engine/mortgage";
import type {
  HouseholdProfile,
  Person,
} from "@/engine/schema/householdProfile";
import {
  partners,
  type Partner,
  type PerPartner,
} from "@/engine/schema/partners";
import type { Assumptions, Scenario } from "@/engine/schema/scenario";
import type { YearMonth } from "@/engine/schema/yearMonth";

export interface Range {
  min: number;
  max: number;
}

/** The lowest and highest value each lever, assumption and one-time event's year can take. null where one doesn't apply. */
export interface ScenarioLimits {
  retirementSpending: Range;
  people: PerPartner<{
    /** null for someone already retired, whose retirement date is past. */
    plannedRetirementYear: Range | null;
    partTimeYears: Range;
    /** null for someone already retired, who is paid their household profile's part-time pay. */
    partTimePay: Range | null;
    cppStartAge: Range;
    oasStartAge: Range;
  }>;
  assumptions: Record<
    Exclude<
      keyof Assumptions,
      "deathAges" | "mortgageRenewalRate" | "mortgagePrepaymentPrivilege"
    >,
    Range
  > & {
    deathAges: PerPartner<Range>;
    /** null without a mortgage. */
    mortgageRenewalRate: Range | null;
    /** null without a mortgage. */
    mortgagePrepaymentPrivilege: Range | null;
  };
  /** Keyed by the payout's holder. null for someone with no employer shares. */
  equityPayoutYear: PerPartner<Range | null>;
  /** null without a mortgage. */
  mortgagePrepaymentYear: Range | null;
  oneTimeCostYear: Range;
}

/** The scenario limits for this household, given the rest of the scenario: its death ages and one-time events. */
export function scenarioLimits(
  profile: HouseholdProfile,
  scenario: Scenario,
): ScenarioLimits {
  const { people, mortgage, balanceDate } = profile;
  // One-time items land in the first period, which is empty when the balance date is in December.
  const firstPeriodYear =
    balanceDate.month === 12 ? balanceDate.year + 1 : balanceDate.year;
  return {
    retirementSpending: fixedRanges.retirementSpending,
    people: eachPartner((partner) => leverLimits(people[partner], balanceDate)),
    assumptions: {
      ...fixedRanges.assumptions,
      deathAges: eachPartner((partner) => ({
        min:
          lastYearAlive(partner, profile, scenario) - people[partner].born.year,
        max: 120,
      })),
      mortgageRenewalRate: mortgage && fixedRanges.mortgageRenewalRate,
      mortgagePrepaymentPrivilege:
        mortgage && fixedRanges.mortgagePrepaymentPrivilege,
    },
    equityPayoutYear: eachPartner(
      (partner) =>
        people[partner].employerShares && {
          min: firstPeriodYear,
          max: deathYear(partner, profile, scenario),
        },
    ),
    // The first period's 1 January has passed, so prepayments start the year after the balance date.
    mortgagePrepaymentYear: mortgage && {
      min: balanceDate.year + 1,
      max: payoffMonth(mortgage, balanceDate).year,
    },
    oneTimeCostYear: {
      min: firstPeriodYear,
      max: Math.max(
        ...partners.map((partner) => deathYear(partner, profile, scenario)),
      ),
    },
  };
}

function leverLimits(
  { retired, born, pay }: Person,
  balanceDate: YearMonth,
): ScenarioLimits["people"][Partner] {
  return {
    ...fixedRanges.levers,
    plannedRetirementYear: retired
      ? null
      : { min: balanceDate.year + 1, max: born.year + 70 },
    // At most their career pay, on the slider's $1,000 steps: part-time work never pays more than full-time.
    partTimePay: retired
      ? null
      : { min: 0, max: Math.floor(pay / 1_000) * 1_000 },
  };
}

/** The last year someone must be alive. Lowering a death age past an event is refused, never a move of the event. */
function lastYearAlive(
  partner: Partner,
  profile: HouseholdProfile,
  scenario: Scenario,
): number {
  const { equityPayout, oneTimeCosts } = scenario;
  let year = profile.balanceDate.year;
  // They live to their own payout.
  if (equityPayout?.holder === partner)
    year = Math.max(year, equityPayout.year);
  // If the other partner dies before the last one-time cost, they live to it.
  const lastCostYear = Math.max(...oneTimeCosts.map((cost) => cost.year));
  if (deathYear(otherPartner(partner), profile, scenario) < lastCostYear)
    year = Math.max(year, lastCostYear);
  return year;
}

/** Each person dies on 31 December of the year they reach their death age. */
const deathYear = (
  partner: Partner,
  { people }: HouseholdProfile,
  { assumptions }: Scenario,
) => people[partner].born.year + assumptions.deathAges[partner];

const eachPartner = <T>(value: (partner: Partner) => T): PerPartner<T> => ({
  first: value("first"),
  second: value("second"),
});

const otherPartner = (partner: Partner): Partner =>
  partner === "first" ? "second" : "first";

// The ranges the sliders offer, whatever the household.
const fixedRanges = {
  retirementSpending: { min: 30_000, max: 150_000 },
  levers: {
    partTimeYears: { min: 0, max: 10 },
    cppStartAge: { min: 60, max: 70 },
    oasStartAge: { min: 65, max: 70 },
  },
  assumptions: {
    investmentReturn: { min: 0.01, max: 0.15 },
    inflation: { min: 0, max: 0.06 },
    wageGrowth: { min: 0, max: 0.06 },
    survivorSpending: { min: 0.5, max: 1 },
    nonRegisteredInterestShare: { min: 0, max: 1 },
  },
  // Only with a mortgage.
  mortgageRenewalRate: { min: 0.01, max: 0.1 },
  mortgagePrepaymentPrivilege: { min: 0, max: 0.25 },
};
