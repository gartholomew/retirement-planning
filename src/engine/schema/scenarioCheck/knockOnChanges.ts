import type { Headline } from "@/engine/schema/scenario";
import {
  keysOf,
  type Path,
  type Range,
} from "@/engine/schema/scenarioCheck/ranges";

/** Its path is in the scenario as given. */
export interface KnockOnChange {
  path: Path;
  from: MovedValue;
  /** Its nearest limit, or what a new scenario has. */
  to: MovedValue;
}

/** A headline, a retirement date or another number a knock-on change moves. */
export type MovedValue = number | Headline | null;

export interface KnockOnChangeRecorder {
  /** Records a knock-on change when `to` differs from `from`, and gives back `to`. */
  moved<Value extends MovedValue>(path: Path, from: Value, to: Value): Value;
}

/** Skips any value with no range. */
export function valuesInsideRanges<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  ranges: Record<Key, Range | null>,
  path: Path,
  recorder: KnockOnChangeRecorder,
): Partial<Record<Key, number>> {
  const inside: Partial<Record<Key, number>> = {};
  for (const key of keysOf(ranges)) {
    const range = ranges[key];
    if (range)
      inside[key] = valueInsideRange(
        range,
        values[key],
        [...path, key],
        recorder,
      );
  }
  return inside;
}

export function valueInsideRange(
  range: Range,
  value: number,
  path: Path,
  recorder: KnockOnChangeRecorder,
): number {
  return recorder.moved(path, value, clamp(value, range));
}

export const clamp = (value: number, { min, max }: Range) =>
  Math.min(Math.max(value, min), max);
