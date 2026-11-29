import { payoffMonth } from "@/engine/mortgage";
import { openingYearOf } from "@/engine/schema/dates";
import type { Deaths } from "@/engine/schema/deaths";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import { eachPartner, type PerPartner } from "@/engine/schema/partners";
import type {
  EquityPayout,
  MortgagePrepayment,
  Scenario,
} from "@/engine/schema/scenario";
import {
  refusalsUnlessInRange,
  type Range,
  type Refusal,
} from "@/engine/schema/scenarioCheck/ranges";

export interface OneTimeEventLimits {
  /** Keyed by the payout's holder. null for someone with no employer shares. */
  equityPayoutYear: PerPartner<Range | null>;
  /** null without a mortgage. */
  mortgagePrepaymentYear: Range | null;
  oneTimeCostYear: Range;
}

export function oneTimeEventLimits(
  { people, mortgage, balanceDate }: HouseholdProfile,
  deaths: Deaths,
): OneTimeEventLimits {
  // One-time events start in the opening year.
  const openingYear = openingYearOf(balanceDate);
  return {
    equityPayoutYear: eachPartner(
      (partner) =>
        people[partner].employerShares && {
          min: openingYear,
          max: deaths.yearByPerson[partner],
        },
    ),
    // Prepayments are paid on 1 January, so the first is in the year after the balance date's.
    mortgagePrepaymentYear: mortgage && {
      min: balanceDate.year + 1,
      max: payoffMonth(mortgage, balanceDate).year,
    },
    oneTimeCostYear: {
      min: openingYear,
      max: deaths.lastDeathYear,
    },
  };
}

export function oneTimeEventRefusals(
  { equityPayout, mortgagePrepayments, oneTimeCosts }: Scenario,
  limits: OneTimeEventLimits,
): Refusal[] {
  return [
    ...equityPayoutRefusals(equityPayout, limits.equityPayoutYear),
    ...prepaymentRefusals(mortgagePrepayments, limits.mortgagePrepaymentYear),
    ...oneTimeCosts.flatMap(({ year }, i) =>
      refusalsUnlessInRange(limits.oneTimeCostYear, year, [
        "oneTimeCosts",
        i,
        "year",
      ]),
    ),
  ];
}

/** The payout's holder holds employer shares, and its year is within their range. */
function equityPayoutRefusals(
  payout: EquityPayout | null,
  rangeByHolder: PerPartner<Range | null>,
): Refusal[] {
  if (!payout) return [];
  const range = rangeByHolder[payout.holder];
  if (!range)
    return [
      { path: ["equityPayout", "holder"], message: "Holds no employer shares" },
    ];
  return refusalsUnlessInRange(range, payout.year, ["equityPayout", "year"]);
}

/** Prepayments need a mortgage. Each is within its range of years, at most one a year, and at least the minimum. */
function prepaymentRefusals(
  prepayments: MortgagePrepayment[],
  range: Range | null,
): Refusal[] {
  if (!prepayments.length) return [];
  if (!range)
    return [{ path: ["mortgagePrepayments"], message: "Needs a mortgage" }];
  return prepayments.flatMap(({ year, amount }, i) => {
    const path = ["mortgagePrepayments", i];
    const refusals = refusalsUnlessInRange(range, year, [...path, "year"]);
    if (prepayments.findIndex((other) => other.year === year) !== i)
      refusals.push({ path: [...path, "year"], message: "One a year" });
    // The amount has no scenario limit: the projection cuts it to what the prepayment privilege allows that year.
    if (amount < MINIMUM_PREPAYMENT)
      refusals.push({
        path: [...path, "amount"],
        message: `At least ${String(MINIMUM_PREPAYMENT)}`,
      });
    return refusals;
  });
}

const MINIMUM_PREPAYMENT = 100;
