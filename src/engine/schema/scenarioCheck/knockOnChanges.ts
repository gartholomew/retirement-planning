import { partners } from "@/engine/schema/partners";
import type {
  Headline,
  OneTimeEvent,
  Scenario,
} from "@/engine/schema/scenario";
import { keysOf } from "@/engine/schema/scenarioCheck/keysOf";
import type { OneTimeEventsInsideLimits } from "@/engine/schema/scenarioCheck/oneTimeEvents";
import type { Path } from "@/engine/schema/scenarioCheck/ranges";

/** Its path is in the scenario as given. */
export type KnockOnChange =
  /** To its nearest limit, or to what a new scenario has. */
  | { path: Path; from: ChangedValue; to: ChangedValue }
  /**
   * For being dated before its range, having no range or one that holds no year, or being a prepayment whose year
   * changes to one another holds.
   */
  | { path: Path; dropped: OneTimeEvent };

/** What a knock-on change can change: a headline, a retirement date or another number. */
export type ChangedValue = number | Headline | null;

/** The scenario brought inside its scenario limits, with null in place of each dropped one-time event. */
export type ScenarioWithDropped = Omit<
  Scenario,
  keyof OneTimeEventsInsideLimits
> &
  OneTimeEventsInsideLimits;

/** Each value that differs between the two, and each one-time event dropped, in the order of the scenario's keys. */
export function knockOnChangesBetween(
  asGiven: Scenario,
  insideLimits: ScenarioWithDropped,
): KnockOnChange[] {
  return keysOf(knockOnChangesByKey).flatMap((key) =>
    knockOnChangesAt(key, asGiven, insideLimits),
  );
}

// A generic key lets TypeScript check each entry of the map against the values at its own key.
function knockOnChangesAt<Key extends keyof Scenario>(
  key: Key,
  asGiven: Pick<Scenario, Key>,
  insideLimits: Pick<ScenarioWithDropped, Key>,
): KnockOnChange[] {
  return knockOnChangesByKey[key](asGiven[key], insideLimits[key], [key]);
}

/** Every value in a record, such as a person's levers. */
function recordKnockOnChanges<T extends Record<keyof T, ChangedValue>>(
  asGiven: T,
  insideLimits: T,
  path: Path,
): KnockOnChange[] {
  return keysOf(asGiven).flatMap((key) =>
    valueKnockOnChanges(asGiven[key], insideLimits[key], [...path, key]),
  );
}

function valueKnockOnChanges(
  from: ChangedValue,
  to: ChangedValue,
  path: Path,
): KnockOnChange[] {
  return from === to ? [] : [{ path, from, to }];
}

/** A one-time event's scenario limit is on its year alone, so its year is the only value compared. */
function oneTimeEventKnockOnChanges(
  asGiven: OneTimeEvent | null,
  insideLimits: OneTimeEvent | null,
  path: Path,
): KnockOnChange[] {
  if (!asGiven) return [];
  if (!insideLimits) return [{ path, dropped: asGiven }];
  return valueKnockOnChanges(asGiven.year, insideLimits.year, [
    ...path,
    "year",
  ]);
}

function eachOneTimeEventKnockOnChanges(
  asGiven: OneTimeEvent[],
  insideLimits: (OneTimeEvent | null)[],
  path: Path,
): KnockOnChange[] {
  return asGiven.flatMap((oneTimeEvent, i) =>
    // A one-time event brought inside its limits stays at its index, as null when it's dropped.
    oneTimeEventKnockOnChanges(oneTimeEvent, insideLimits[i] ?? null, [
      ...path,
      i,
    ]),
  );
}

/** Its type needs an entry for every key of a scenario, so none goes uncompared. */
const knockOnChangesByKey: {
  [Key in keyof Scenario]: (
    asGiven: Scenario[Key],
    insideLimits: ScenarioWithDropped[Key],
    path: Path,
  ) => KnockOnChange[];
} = {
  headline: valueKnockOnChanges,
  retirementSpending: valueKnockOnChanges,
  people: (asGiven, insideLimits, path) =>
    partners.flatMap((partner) =>
      recordKnockOnChanges(asGiven[partner], insideLimits[partner], [
        ...path,
        partner,
      ]),
    ),
  assumptions: (
    { deathAges: deathAgesAsGiven, ...asGiven },
    { deathAges: deathAgesInsideLimits, ...insideLimits },
    path,
  ) => [
    ...recordKnockOnChanges(asGiven, insideLimits, path),
    ...recordKnockOnChanges(deathAgesAsGiven, deathAgesInsideLimits, [
      ...path,
      "deathAges",
    ]),
  ],
  equityPayout: oneTimeEventKnockOnChanges,
  mortgagePrepayments: eachOneTimeEventKnockOnChanges,
  oneTimeCosts: eachOneTimeEventKnockOnChanges,
};
