import { payoffMonth } from "@/engine/mortgage";
import { openingYearOf } from "@/engine/schema/dates";
import type { Deaths } from "@/engine/schema/deaths";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import { eachPartner, type PerPartner } from "@/engine/schema/partners";
import type {
  EquityPayout,
  MortgagePrepayment,
  OneTimeEvent,
  Scenario,
} from "@/engine/schema/scenario";
import {
  knockOnChangesUnlessInRange,
  type KnockOnChange,
} from "@/engine/schema/scenarioCheck/knockOnChanges";
import {
  refusalsUnlessInRange,
  type Path,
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

export function oneTimeEventKnockOnChanges(
  { equityPayout, mortgagePrepayments, oneTimeCosts }: Scenario,
  limits: OneTimeEventLimits,
): KnockOnChange[] {
  return [
    ...payoutKnockOnChanges(equityPayout, limits.equityPayoutYear),
    ...prepaymentKnockOnChanges(
      mortgagePrepayments,
      limits.mortgagePrepaymentYear,
    ),
    ...oneTimeCosts.flatMap((cost, i) =>
      knockOnChangesUnlessYearInRange(limits.oneTimeCostYear, cost, [
        "oneTimeCosts",
        i,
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

function payoutKnockOnChanges(
  payout: EquityPayout | null,
  rangeByHolder: PerPartner<Range | null>,
): KnockOnChange[] {
  return payout
    ? knockOnChangesUnlessYearInRange(rangeByHolder[payout.holder], payout, [
        "equityPayout",
      ])
    : [];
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

/** A prepayment whose year changes to one another prepayment holds is dropped, since there's at most one a year. */
function prepaymentKnockOnChanges(
  prepayments: MortgagePrepayment[],
  range: Range | null,
): KnockOnChange[] {
  const prepaymentYears = new Set(prepayments.map(({ year }) => year));
  return prepayments.flatMap((prepayment, i) => {
    const path = ["mortgagePrepayments", i];
    // A prepayment dated after its range changes to the range's latest year.
    if (range && prepayment.year > range.max) {
      if (prepaymentYears.has(range.max))
        return [{ path, dropped: prepayment }];
      prepaymentYears.add(range.max);
    }
    return knockOnChangesUnlessYearInRange(range, prepayment, path);
  });
}

/**
 * A one-time event dated after its range changes to the range's latest year. A one-time event is dropped when it's
 * dated before its range, or its range is null or holds no year.
 */
function knockOnChangesUnlessYearInRange(
  range: Range | null,
  oneTimeEvent: OneTimeEvent,
  path: Path,
): KnockOnChange[] {
  // A one-time event dated before its range is past. The balances already hold one that happened.
  // A range can end before it starts, such as the prepayment range of a mortgage paid off in the balance date's year.
  if (!range || oneTimeEvent.year < range.min || range.max < range.min)
    return [{ path, dropped: oneTimeEvent }];
  return knockOnChangesUnlessInRange(range, oneTimeEvent.year, [
    ...path,
    "year",
  ]);
}

const MINIMUM_PREPAYMENT = 100;
