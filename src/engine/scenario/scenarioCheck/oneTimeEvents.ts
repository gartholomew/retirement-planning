import { openingYearOf, type YearMonth } from "@/engine/dates";
import { deathAgeToDieIn } from "@/engine/deathAge";
import {
  eachPartner,
  otherPartner,
  payoffMonth,
  type HouseholdProfile,
  type Partner,
  type PerPartner,
} from "@/engine/householdProfile";
import type { Deaths } from "@/engine/scenario/deaths";
import type {
  EquityPayout,
  MortgagePrepayment,
  OneTimeCost,
  OneTimeEvents,
} from "@/engine/scenario/scenario";
import {
  clamp,
  refusalsUnlessInsideLimits,
  type Limits,
  type Path,
  type Refusal,
} from "@/engine/scenario/scenarioCheck/limits";

export interface OneTimeEventLimits {
  /** Keyed by the payout's holder. null for someone with no employer shares. */
  equityPayoutYear: PerPartner<Limits | null>;
  /** null without a mortgage. */
  mortgagePrepaymentYear: Limits | null;
  oneTimeCostYear: Limits;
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

/**
 * At least the age reached in the balance date's year. A payout needs its holder alive in its year, and a one-time cost
 * needs one partner alive in its year.
 */
export function lowestDeathAgeByPerson(
  { people, balanceDate }: HouseholdProfile,
  oneTimeEvents: OneTimeEvents,
  deaths: Deaths,
): PerPartner<number> {
  return eachPartner((partner) =>
    deathAgeToDieIn(
      people[partner].born,
      latestYearNeedingThemAlive(
        partner,
        balanceDate,
        oneTimeEvents,
        deaths.yearByPerson,
      ),
    ),
  );
}

export function oneTimeEventRefusals(
  { equityPayout, mortgagePrepayments, oneTimeCosts }: OneTimeEvents,
  limits: OneTimeEventLimits,
): Refusal[] {
  return [
    ...equityPayoutRefusals(equityPayout, limits.equityPayoutYear),
    ...prepaymentRefusals(mortgagePrepayments, limits.mortgagePrepaymentYear),
    ...repeatedIdRefusals(mortgagePrepayments, [
      "oneTimeEvents",
      "mortgagePrepayments",
    ]),
    ...oneTimeCosts.flatMap(({ year }, i) =>
      refusalsUnlessInsideLimits(limits.oneTimeCostYear, year, [
        "oneTimeEvents",
        "oneTimeCosts",
        i,
        "year",
      ]),
    ),
    ...repeatedIdRefusals(oneTimeCosts, ["oneTimeEvents", "oneTimeCosts"]),
  ];
}

/** A dropped prepayment or one-time cost is left out of its list, and a dropped payout is null. */
export function oneTimeEventsInsideLimits(
  { equityPayout, mortgagePrepayments, oneTimeCosts }: OneTimeEvents,
  limits: OneTimeEventLimits,
): OneTimeEvents {
  return {
    equityPayout: payoutInsideLimits(equityPayout, limits.equityPayoutYear),
    mortgagePrepayments: prepaymentsInsideLimits(
      mortgagePrepayments,
      limits.mortgagePrepaymentYear,
    ),
    oneTimeCosts: oneTimeCosts.flatMap((cost) => {
      const year = yearInsideLimits(limits.oneTimeCostYear, cost.year);
      return year === null ? [] : [{ ...cost, year }];
    }),
  };
}

function latestYearNeedingThemAlive(
  partner: Partner,
  balanceDate: YearMonth,
  { equityPayout, oneTimeCosts }: OneTimeEvents,
  deathYearByPerson: PerPartner<number>,
): number {
  let year = balanceDate.year;
  if (equityPayout?.holder === partner)
    year = Math.max(year, equityPayout.year);
  for (const cost of oneTimeCosts)
    if (deathYearByPerson[otherPartner(partner)] < cost.year)
      year = Math.max(year, cost.year);
  return year;
}

/** The payout's holder holds employer shares, and its year is inside its limits. */
function equityPayoutRefusals(
  payout: EquityPayout | null,
  yearLimitsByHolder: PerPartner<Limits | null>,
): Refusal[] {
  if (!payout) return [];
  const yearLimits = yearLimitsByHolder[payout.holder];
  if (!yearLimits)
    return [
      {
        path: ["oneTimeEvents", "equityPayout", "holder"],
        message: "Holds no employer shares",
      },
    ];
  return refusalsUnlessInsideLimits(yearLimits, payout.year, [
    "oneTimeEvents",
    "equityPayout",
    "year",
  ]);
}

function payoutInsideLimits(
  payout: EquityPayout | null,
  yearLimitsByHolder: PerPartner<Limits | null>,
): EquityPayout | null {
  if (!payout) return null;
  const year = yearInsideLimits(yearLimitsByHolder[payout.holder], payout.year);
  return year === null ? null : { ...payout, year };
}

/** Prepayments need a mortgage. Each is inside its year limits, at most one a year, and at least the minimum. */
function prepaymentRefusals(
  prepayments: MortgagePrepayment[],
  yearLimits: Limits | null,
): Refusal[] {
  if (!prepayments.length) return [];
  if (!yearLimits)
    return [
      {
        path: ["oneTimeEvents", "mortgagePrepayments"],
        message: "Needs a mortgage",
      },
    ];
  return prepayments.flatMap(({ year, amount }, i) => {
    const path = ["oneTimeEvents", "mortgagePrepayments", i];
    const refusals = refusalsUnlessInsideLimits(yearLimits, year, [
      ...path,
      "year",
    ]);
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
function prepaymentsInsideLimits(
  prepayments: MortgagePrepayment[],
  yearLimits: Limits | null,
): MortgagePrepayment[] {
  const prepaymentYears = new Set(prepayments.map(({ year }) => year));
  return prepayments.flatMap((prepayment) => {
    // A prepayment dated after its limits changes to the latest year they allow.
    if (yearLimits && prepayment.year > yearLimits.max) {
      if (prepaymentYears.has(yearLimits.max)) return [];
      prepaymentYears.add(yearLimits.max);
    }
    const year = yearInsideLimits(yearLimits, prepayment.year);
    return year === null ? [] : [{ ...prepayment, year }];
  });
}

/** A knock-on change finds a prepayment or one-time cost by its id, so no two in one list can share one. */
function repeatedIdRefusals(
  prepaymentsOrCosts: (MortgagePrepayment | OneTimeCost)[],
  path: Path,
): Refusal[] {
  return prepaymentsOrCosts.flatMap(({ id }, i) =>
    prepaymentsOrCosts.findIndex((other) => other.id === id) === i
      ? []
      : [{ path: [...path, i, "id"], message: "Already used" }],
  );
}

/**
 * A year after its limits changes to the latest year they allow. It's null when its one-time event is dropped: dated
 * before its limits, or with no limits or limits that hold no year.
 */
function yearInsideLimits(
  yearLimits: Limits | null,
  year: number,
): number | null {
  // A one-time event dated before its limits is past. The balances already hold one that happened.
  // Limits hold no year when the latest year they allow is before the earliest, such as the prepayment limits of a
  // mortgage paid off in the balance date's year.
  if (!yearLimits || year < yearLimits.min || yearLimits.max < yearLimits.min)
    return null;
  return clamp(year, yearLimits);
}

const MINIMUM_PREPAYMENT = 100;
