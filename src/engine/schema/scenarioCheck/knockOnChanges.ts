import type { Headline, Scenario } from "@/engine/schema/scenario";
import {
  valuesWithRanges,
  type Path,
  type Range,
} from "@/engine/schema/scenarioCheck/ranges";

/** Its path is in the scenario as given. */
export interface KnockOnChange {
  path: Path;
  from: ChangedValue;
  /** Its nearest limit, or what a new scenario has. */
  to: ChangedValue;
}

/** What a knock-on change can change: a headline, a retirement date or another number. */
export type ChangedValue = number | Headline | null;

export function withKnockOnChangesApplied<S extends Scenario>(
  scenario: S,
  knockOnChanges: KnockOnChange[],
): S {
  const applied = knockOnChanges.reduce<unknown>(
    (node, { path, to }) => withValueAt(node, path, to),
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

/** `node` with `value` where `path` leads. Only the objects along the path are copied. */
function withValueAt(
  node: unknown,
  [key, ...rest]: Path,
  value: ChangedValue,
): unknown {
  if (key === undefined) return value;
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- A knock-on change's path leads only through the scenario's objects.
  const object = node as Record<PropertyKey, unknown>;
  return { ...object, [key]: withValueAt(object[key], rest, value) };
}
