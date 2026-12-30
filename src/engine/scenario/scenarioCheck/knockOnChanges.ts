import type {
  Headline,
  OneTimeEvent,
  Scenario,
} from "@/engine/scenario/scenario";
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
  return knockOnChangesAt([], asGiven, insideLimits);
}

/** The knock-on changes in a scenario, or in one part of it, such as its levers, a one-time event or a single value. */
function knockOnChangesAt(
  path: Path,
  asGiven: unknown,
  insideLimits: unknown,
): KnockOnChange[] {
  if (asGiven === insideLimits) return [];
  if (isOneTimeEventList(asGiven) && isOneTimeEventList(insideLimits))
    return asGiven.flatMap((oneTimeEvent, i) =>
      knockOnChangesAt(
        [...path, i],
        oneTimeEvent,
        insideLimits.find(({ id }) => id === oneTimeEvent.id),
      ),
    );
  if (isObject(asGiven) && isObject(insideLimits))
    return Object.entries(asGiven).flatMap(([key, value]) =>
      knockOnChangesAt([...path, key], value, Reflect.get(insideLimits, key)),
    );
  if (isObject(asGiven))
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- This function takes a value of any type, but the only objects a scenario loses are its one-time events.
    return [{ path, dropped: asGiven as OneTimeEvent }];
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- This function takes a value of any type, but the only single values the scenario check changes are numbers, headlines and null.
  return [{ path, from: asGiven, to: insideLimits } as KnockOnChange];
}

/** Each list in a scenario holds one-time events with ids, so this checks only that the value is a list. */
const isOneTimeEventList = (value: unknown): value is { id: string }[] =>
  Array.isArray(value);

const isObject = (value: unknown): value is object =>
  typeof value === "object" && value !== null;

/** What a knock-on change can change: a headline, a retirement date or another number. */
type ChangedValue = number | Headline | null;
