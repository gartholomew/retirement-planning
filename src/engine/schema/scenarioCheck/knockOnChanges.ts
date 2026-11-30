import type {
  Headline,
  OneTimeEvent,
  Scenario,
} from "@/engine/schema/scenario";
import {
  valuesWithRanges,
  type Path,
  type Range,
} from "@/engine/schema/scenarioCheck/ranges";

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

export function withKnockOnChangesApplied<S extends Scenario>(
  scenario: S,
  knockOnChanges: KnockOnChange[],
): S {
  // Applied in reverse, so a dropped one-time event never shifts the index of a knock-on change still to apply.
  // Each array's knock-on changes come in index order.
  const applied = knockOnChanges
    .toReversed()
    .reduce<unknown>(
      (node, change) =>
        withValueAt(node, change.path, "to" in change ? change.to : DROPPED),
      scenario,
    );
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- TypeScript can't follow a path into the scenario, so it can't check that each value fits where it's written.
  return applied as S;
}

export function knockOnChangesUnlessEachInRange<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  ranges: Record<Key, Range | null>,
  path: Path,
): KnockOnChange[] {
  return valuesWithRanges(values, ranges, path).flatMap(
    ({ range, value, path: valuePath }) =>
      knockOnChangesUnlessInRange(range, value, valuePath),
  );
}

/** A value outside its range is changed to its nearest limit. */
export function knockOnChangesUnlessInRange(
  range: Range,
  value: number,
  path: Path,
): KnockOnChange[] {
  const to = clamp(value, range);
  return to === value ? [] : [{ path, from: value, to }];
}

export const clamp = (value: number, { min, max }: Range) =>
  Math.min(Math.max(value, min), max);

/** `node` with `value` where `path` leads. Only the objects and arrays along the path are copied. */
function withValueAt(
  node: unknown,
  [key, ...rest]: Path,
  value: ChangedValue | typeof DROPPED,
): unknown {
  if (key === undefined) return value;
  if (Array.isArray(node)) {
    const index = Number(key);
    const child = withValueAt(node[index], rest, value);
    return child === DROPPED
      ? node.toSpliced(index, 1)
      : node.with(index, child);
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- A knock-on change's path leads only through the scenario's objects and arrays.
  const object = node as Record<PropertyKey, unknown>;
  const child = withValueAt(object[key], rest, value);
  // A scenario's payout is null when it has none.
  return { ...object, [key]: child === DROPPED ? null : child };
}

/** In place of a dropped one-time event: it leaves its array, or a payout becomes null. */
const DROPPED = Symbol("dropped");
