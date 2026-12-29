import { partnerKeys } from "@/engine/householdProfile";
import type {
  Headline,
  Levers,
  MortgagePrepayment,
  OneTimeCost,
  OneTimeEvent,
  OneTimeEvents,
  Scenario,
} from "@/engine/scenario/scenario";
import { keysOf } from "@/engine/scenario/scenarioCheck/keysOf";
import type { Path } from "@/engine/scenario/scenarioCheck/limits";

/** Its path is in the scenario as given. */
export type KnockOnChange =
  /** To its nearest limit, or to what a new scenario has. */
  | { path: Path; from: ChangedValue; to: ChangedValue }
  /**
   * For being dated before its limits, having no limits or limits that hold no year, or being a prepayment whose year
   * changes to one another holds.
   */
  | { path: Path; dropped: OneTimeEvent };

/** Each value that differs between the two, and each one-time event dropped, in the order of the scenario's keys. */
export function knockOnChangesBetween(
  asGiven: Scenario,
  insideLimits: Scenario,
): KnockOnChange[] {
  return knockOnChangesAtEachKey(
    knockOnChangesByScenarioKey,
    asGiven,
    insideLimits,
    [],
  );
}

/** The knock-on changes at each key `byKey` compares, in the order of its keys. */
function knockOnChangesAtEachKey<T>(
  byKey: KnockOnChangesByKey<T>,
  asGiven: T,
  insideLimits: T,
  path: Path,
): KnockOnChange[] {
  return keysOf(byKey).flatMap((key) =>
    knockOnChangesAt(byKey, key, asGiven, insideLimits, path),
  );
}

// A generic key lets TypeScript check each entry of the map against the values at its own key.
function knockOnChangesAt<T, Key extends keyof T>(
  byKey: KnockOnChangesByKey<T>,
  key: Key,
  asGiven: Pick<T, Key>,
  insideLimits: Pick<T, Key>,
  path: Path,
): KnockOnChange[] {
  return byKey[key](asGiven[key], insideLimits[key], [...path, key]);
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

/** Each prepayment or one-time cost is found inside its limits by its id, and is dropped when it isn't there. */
function eachOneTimeEventKnockOnChanges(
  asGiven: (MortgagePrepayment | OneTimeCost)[],
  insideLimits: (MortgagePrepayment | OneTimeCost)[],
  path: Path,
): KnockOnChange[] {
  return asGiven.flatMap((oneTimeEvent, i) =>
    oneTimeEventKnockOnChanges(
      oneTimeEvent,
      insideLimits.find(({ id }) => id === oneTimeEvent.id) ?? null,
      [...path, i],
    ),
  );
}

/** What a knock-on change can change: a headline, a retirement date or another number. */
type ChangedValue = number | Headline | null;

/** How each key of a scenario, or of one of its parts, is compared. Its type needs an entry for every key, optional or not. */
type KnockOnChangesByKey<T> = {
  [Key in keyof T]-?: (
    asGiven: T[Key],
    insideLimits: T[Key],
    path: Path,
  ) => KnockOnChange[];
};

const knockOnChangesByScenarioKey: KnockOnChangesByKey<Scenario> = {
  levers: (asGiven, insideLimits, path) =>
    knockOnChangesAtEachKey(
      knockOnChangesByLeversKey,
      asGiven,
      insideLimits,
      path,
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
  oneTimeEvents: (asGiven, insideLimits, path) =>
    knockOnChangesAtEachKey(
      knockOnChangesByOneTimeEventsKey,
      asGiven,
      insideLimits,
      path,
    ),
};

const knockOnChangesByLeversKey: KnockOnChangesByKey<Levers> = {
  solvedFor: valueKnockOnChanges,
  retirementSpending: valueKnockOnChanges,
  people: (asGiven, insideLimits, path) =>
    partnerKeys.flatMap((partnerKey) =>
      recordKnockOnChanges(asGiven[partnerKey], insideLimits[partnerKey], [
        ...path,
        partnerKey,
      ]),
    ),
};

const knockOnChangesByOneTimeEventsKey: KnockOnChangesByKey<OneTimeEvents> = {
  equityPayout: oneTimeEventKnockOnChanges,
  mortgagePrepayments: eachOneTimeEventKnockOnChanges,
  oneTimeCosts: eachOneTimeEventKnockOnChanges,
};
