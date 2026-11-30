import type { YearMonth } from "@/engine/schema/dates";
import {
  deathAgeToDieIn,
  maxDeathAge,
  type Deaths,
} from "@/engine/schema/deaths";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import {
  eachPartner,
  partners,
  type Partner,
  type PerPartner,
} from "@/engine/schema/partners";
import type { Assumptions, Scenario } from "@/engine/schema/scenario";
import {
  knockOnChangesUnlessEachInRange,
  knockOnChangesUnlessInRange,
  type KnockOnChange,
} from "@/engine/schema/scenarioCheck/knockOnChanges";
import {
  refusalsUnlessEachInRange,
  refusalsUnlessInRange,
  type Range,
  type Refusal,
} from "@/engine/schema/scenarioCheck/ranges";

export type AssumptionLimits = Record<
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

export function assumptionLimits(
  profile: HouseholdProfile,
  scenario: Scenario,
  deaths: Deaths,
): AssumptionLimits {
  return limitsForLastYearsAlive(
    profile,
    eachPartner((partner) =>
      lastYearAlive(
        partner,
        profile.balanceDate,
        scenario,
        deaths.yearByPerson,
      ),
    ),
  );
}

/** No one-time event raises a death age's lowest value. */
export function assumptionLimitsWithoutOneTimeEvents(
  profile: HouseholdProfile,
): AssumptionLimits {
  return limitsForLastYearsAlive(
    profile,
    eachPartner(() => profile.balanceDate.year),
  );
}

export function assumptionRefusals(
  assumptions: Assumptions,
  { deathAges, ...ranges }: AssumptionLimits,
): Refusal[] {
  return [
    ...refusalsUnlessEachInRange(assumptions, ranges, ["assumptions"]),
    ...partners.flatMap((partner) =>
      refusalsUnlessInRange(
        deathAges[partner],
        assumptions.deathAges[partner],
        ["assumptions", "deathAges", partner],
      ),
    ),
  ];
}

export function assumptionKnockOnChanges(
  assumptions: Assumptions,
  { deathAges, ...ranges }: AssumptionLimits,
): KnockOnChange[] {
  return [
    ...knockOnChangesUnlessEachInRange(assumptions, ranges, ["assumptions"]),
    ...partners.flatMap((partner) =>
      knockOnChangesUnlessInRange(
        deathAges[partner],
        assumptions.deathAges[partner],
        ["assumptions", "deathAges", partner],
      ),
    ),
  ];
}

/** Each death age's lowest value has the person alive to the end of their last year alive. */
function limitsForLastYearsAlive(
  { people, mortgage }: HouseholdProfile,
  lastYearAliveByPerson: PerPartner<number>,
): AssumptionLimits {
  return {
    ...fixedRanges.assumptions,
    deathAges: eachPartner((partner) => ({
      min: deathAgeToDieIn(people[partner], lastYearAliveByPerson[partner]),
      max: maxDeathAge,
    })),
    mortgageRenewalRate: mortgage && fixedRanges.mortgageRenewalRate,
    mortgagePrepaymentPrivilege:
      mortgage && fixedRanges.mortgagePrepaymentPrivilege,
  };
}

function lastYearAlive(
  partner: Partner,
  balanceDate: YearMonth,
  { equityPayout, oneTimeCosts }: Scenario,
  deathYears: PerPartner<number>,
): number {
  let year = balanceDate.year;
  // Their payout needs them alive.
  if (equityPayout?.holder === partner)
    year = Math.max(year, equityPayout.year);
  // A one-time cost after the other partner's death needs them alive too.
  for (const cost of oneTimeCosts)
    if (deathYears[otherPartner(partner)] < cost.year)
      year = Math.max(year, cost.year);
  return year;
}

const otherPartner = (partner: Partner): Partner =>
  partner === "first" ? "second" : "first";

// The same for every household.
const fixedRanges = {
  assumptions: {
    investmentReturn: { min: 0, max: 0.15 },
    inflation: { min: 0, max: 0.06 },
    wageGrowth: { min: 0, max: 0.06 },
    survivorSpending: { min: 0.5, max: 1 },
    nonRegisteredInterestShare: { min: 0, max: 1 },
  },
  // Only with a mortgage.
  mortgageRenewalRate: { min: 0.01, max: 0.1 },
  mortgagePrepaymentPrivilege: { min: 0, max: 0.25 },
};
