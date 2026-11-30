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
import type { Assumptions, OneTimeEvents } from "@/engine/schema/scenario";
import {
  clamp,
  refusalsUnlessEachInsideLimits,
  refusalsUnlessInsideLimits,
  valuesInsideLimits,
  type Limits,
  type Refusal,
} from "@/engine/schema/scenarioCheck/limits";

export type AssumptionLimits = Record<
  Exclude<
    keyof Assumptions,
    "deathAges" | "mortgageRenewalRate" | "mortgagePrepaymentPrivilege"
  >,
  Limits
> & {
  deathAges: PerPartner<Limits>;
  /** null without a mortgage. */
  mortgageRenewalRate: Limits | null;
  /** null without a mortgage. */
  mortgagePrepaymentPrivilege: Limits | null;
};

export function assumptionLimits(
  { people, mortgage, balanceDate }: HouseholdProfile,
  oneTimeEvents: OneTimeEvents,
  deaths: Deaths,
): AssumptionLimits {
  return {
    ...fixedLimits.assumptions,
    deathAges: eachPartner((partner) => {
      const lastYear = lastYearAlive(
        partner,
        balanceDate,
        oneTimeEvents,
        deaths.yearByPerson,
      );
      return {
        min: deathAgeToDieIn(people[partner], lastYear),
        max: maxDeathAge,
      };
    }),
    mortgageRenewalRate: mortgage && fixedLimits.mortgageRenewalRate,
    mortgagePrepaymentPrivilege:
      mortgage && fixedLimits.mortgagePrepaymentPrivilege,
  };
}

export function assumptionRefusals(
  assumptions: Assumptions,
  { deathAges, ...otherLimits }: AssumptionLimits,
): Refusal[] {
  return [
    ...refusalsUnlessEachInsideLimits(assumptions, otherLimits, [
      "assumptions",
    ]),
    ...partners.flatMap((partner) =>
      refusalsUnlessInsideLimits(
        deathAges[partner],
        assumptions.deathAges[partner],
        ["assumptions", "deathAges", partner],
      ),
    ),
  ];
}

export function assumptionsInsideLimits(
  assumptions: Assumptions,
  { deathAges, ...otherLimits }: AssumptionLimits,
): Assumptions {
  return {
    ...valuesInsideLimits(assumptions, otherLimits),
    deathAges: eachPartner((partner) =>
      clamp(assumptions.deathAges[partner], deathAges[partner]),
    ),
  };
}

function lastYearAlive(
  partner: Partner,
  balanceDate: YearMonth,
  { equityPayout, oneTimeCosts }: OneTimeEvents,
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
const fixedLimits = {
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
