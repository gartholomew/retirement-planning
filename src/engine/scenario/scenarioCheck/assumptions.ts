import { maxDeathAge } from "@/engine/deathAge";
import {
  eachPartner,
  type HouseholdProfile,
  type PerPartner,
} from "@/engine/householdProfile";
import type { Assumptions } from "@/engine/scenario/scenario";
import {
  recordCheck,
  valueCheckByKey,
  type LimitCheckResult,
  type Limits,
} from "@/engine/scenario/scenarioCheck/limits";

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
  { mortgage }: HouseholdProfile,
  lowestDeathAgeByPerson: PerPartner<number>,
): AssumptionLimits {
  return {
    ...fixedLimits.assumptions,
    deathAges: eachPartner((partnerKey) => ({
      min: lowestDeathAgeByPerson[partnerKey],
      max: maxDeathAge,
    })),
    mortgageRenewalRate: mortgage && fixedLimits.mortgageRenewalRate,
    mortgagePrepaymentPrivilege:
      mortgage && fixedLimits.mortgagePrepaymentPrivilege,
  };
}

export function assumptionsCheck(
  assumptions: Assumptions,
  { deathAges, ...otherLimits }: AssumptionLimits,
): LimitCheckResult<Assumptions> {
  return recordCheck({
    ...valueCheckByKey(assumptions, otherLimits, ["assumptions"]),
    deathAges: recordCheck(
      valueCheckByKey(assumptions.deathAges, deathAges, [
        "assumptions",
        "deathAges",
      ]),
    ),
  });
}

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
