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
import type { Refusal } from "@/engine/refusal";
import { minimumPrepayment } from "@/engine/rules";
import type { Deaths } from "@/engine/scenario/deaths";
import type {
  EquityPayout,
  MortgagePrepayment,
  OneTimeCost,
  OneTimeEvent,
  OneTimeEvents,
} from "@/engine/scenario/scenario";
import type { ScenarioRefusalReason } from "@/engine/scenario/scenarioCheck/scenarioRefusalReason";
import {
  recordCheck,
  valueCheck,
  type LimitCheckResult,
  type Limits,
  type Path,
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

/** A dropped prepayment or one-time cost is left out of its list, and a dropped payout is null. */
export function oneTimeEventsCheck(
  { equityPayout, mortgagePrepayments, oneTimeCosts }: OneTimeEvents,
  limits: OneTimeEventLimits,
): LimitCheckResult<OneTimeEvents> {
  return recordCheck({
    equityPayout: equityPayoutCheck(equityPayout, limits.equityPayoutYear),
    mortgagePrepayments: prepaymentsCheck(
      mortgagePrepayments,
      limits.mortgagePrepaymentYear,
    ),
    oneTimeCosts: listCheck(
      oneTimeCosts.map((cost, i) =>
        oneTimeEventCheck(cost, limits.oneTimeCostYear, [
          "oneTimeEvents",
          "oneTimeCosts",
          i,
        ]),
      ),
    ),
  });
}

/**
 * A prepayment below the minimum, and an id an earlier prepayment or one-time cost in its list has. No change to the
 * household profile can break these rules, so they need no knock-on change.
 */
export function idAndAmountRefusals({
  mortgagePrepayments,
  oneTimeCosts,
}: OneTimeEvents): Refusal<ScenarioRefusalReason>[] {
  return [
    // The amount has no scenario limit: the projection cuts it to what the prepayment privilege allows that year.
    ...mortgagePrepayments.flatMap(({ amount }, i) =>
      amount < minimumPrepayment
        ? [
            {
              path: ["oneTimeEvents", "mortgagePrepayments", i, "amount"],
              reason: {
                kind: "belowMinimum",
                minimum: minimumPrepayment,
              } as const,
            },
          ]
        : [],
    ),
    ...repeatedIdRefusals(mortgagePrepayments, [
      "oneTimeEvents",
      "mortgagePrepayments",
    ]),
    ...repeatedIdRefusals(oneTimeCosts, ["oneTimeEvents", "oneTimeCosts"]),
  ];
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
function equityPayoutCheck(
  payout: EquityPayout | null,
  yearLimitsByHolder: PerPartner<Limits | null>,
): LimitCheckResult<EquityPayout | null> {
  if (!payout) return { refusals: [], insideLimits: null };
  const yearLimits = yearLimitsByHolder[payout.holder];
  if (!yearLimits)
    return {
      refusals: [
        {
          path: ["oneTimeEvents", "equityPayout", "holder"],
          reason: { kind: "noEmployerShares" },
        },
      ],
      insideLimits: null,
    };
  return oneTimeEventCheck(payout, yearLimits, [
    "oneTimeEvents",
    "equityPayout",
  ]);
}

/** Prepayments need a mortgage, and come at most one a year. */
function prepaymentsCheck(
  prepayments: MortgagePrepayment[],
  yearLimits: Limits | null,
): LimitCheckResult<MortgagePrepayment[]> {
  const path = ["oneTimeEvents", "mortgagePrepayments"];
  if (!yearLimits)
    return {
      refusals: prepayments.length
        ? [{ path, reason: { kind: "noMortgage" } }]
        : [],
      insideLimits: [],
    };
  return listCheck(
    prepayments.map((prepayment, i) => {
      const { refusals, insideLimits } = oneTimeEventCheck(
        prepayment,
        yearLimits,
        [...path, i],
      );
      return {
        refusals: [
          ...refusals,
          ...oneAYearRefusals(prepayment, i, prepayments, path),
        ],
        insideLimits: changesToHeldYear(prepayment, i, prepayments, yearLimits)
          ? null
          : insideLimits,
      };
    }),
  );
}

/**
 * A year after its limits changes to the latest year they allow. Its one-time event is dropped, as null, when dated
 * before its limits or when they hold no year.
 */
function oneTimeEventCheck<T extends OneTimeEvent>(
  oneTimeEvent: T,
  yearLimits: Limits,
  path: Path,
): LimitCheckResult<T | null> {
  const { refusals, insideLimits: year } = valueCheck(
    yearLimits,
    oneTimeEvent.year,
    [...path, "year"],
  );
  // A one-time event dated before its limits is past. The balances already hold one that happened.
  // Limits hold no year when the latest year they allow is before the earliest, such as the prepayment limits of a
  // mortgage paid off in the balance date's year.
  const dropped =
    oneTimeEvent.year < yearLimits.min || yearLimits.max < yearLimits.min;
  return { refusals, insideLimits: dropped ? null : { ...oneTimeEvent, year } };
}

/**
 * Each one-time event's refusals, in order, and the one-time events inside their limits, leaving out each one
 * dropped.
 */
function listCheck<T extends OneTimeEvent>(
  results: LimitCheckResult<T | null>[],
): LimitCheckResult<T[]> {
  return {
    refusals: results.flatMap(({ refusals }) => refusals),
    insideLimits: results.flatMap(({ insideLimits }) =>
      insideLimits === null ? [] : [insideLimits],
    ),
  };
}

/** A prepayment in the same year as an earlier one is refused. */
function oneAYearRefusals(
  { year }: MortgagePrepayment,
  i: number,
  prepayments: MortgagePrepayment[],
  path: Path,
): Refusal<ScenarioRefusalReason>[] {
  return prepayments.findIndex((other) => other.year === year) === i
    ? []
    : [
        {
          path: [...path, i, "year"],
          reason: { kind: "secondPrepaymentInAYear" },
        },
      ];
}

/**
 * Whether a prepayment dated after its limits would change to a year another holds: one dated in the latest year they
 * allow, or an earlier one also dated after them. There's at most one prepayment a year, so this one is dropped.
 */
function changesToHeldYear(
  { year }: MortgagePrepayment,
  i: number,
  prepayments: MortgagePrepayment[],
  { max }: Limits,
): boolean {
  return (
    year > max &&
    prepayments.some(
      (other, j) => other.year === max || (j < i && other.year > max),
    )
  );
}

/** A knock-on change finds a prepayment or one-time cost by its id, so no two in one list can share one. */
function repeatedIdRefusals(
  prepaymentsOrCosts: (MortgagePrepayment | OneTimeCost)[],
  path: Path,
): Refusal<ScenarioRefusalReason>[] {
  return prepaymentsOrCosts.flatMap(({ id }, i) =>
    prepaymentsOrCosts.findIndex((other) => other.id === id) === i
      ? []
      : [{ path: [...path, i, "id"], reason: { kind: "repeatedId" } }],
  );
}
