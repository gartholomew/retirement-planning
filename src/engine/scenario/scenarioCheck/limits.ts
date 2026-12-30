import type { Refusal } from "@/engine/refusal";
import type { ScenarioRefusalReason } from "@/engine/scenario/scenarioCheck/scenarioRefusalReason";

/** The lowest and highest a value can take. */
export interface Limits {
  min: number;
  max: number;
}

export type Path = PropertyKey[];

/**
 * What checking a value against its limits gives: the refusals of any part of it, and the value brought back inside
 * them. A rule that brings a value inside its limits returns its refusals beside that value, rather than recording
 * them on the side, as docs/adr/0005-scenario-check-rules-return-refusals-and-value.md explains.
 */
export interface LimitCheckResult<T> {
  refusals: Refusal<ScenarioRefusalReason>[];
  insideLimits: T;
}

/** A value outside its limits is refused, and changes to its nearest limit. */
export function valueCheck(
  limits: Limits,
  value: number,
  path: Path,
): LimitCheckResult<number> {
  return {
    refusals: refusalsUnlessInsideLimits(limits, value, path),
    insideLimits: clamp(value, limits),
  };
}

/** Each value with limits, checked. A value whose limits are null passes as it is. */
export function valueCheckByKey<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  limitsByKey: Record<Key, Limits | null>,
  path: Path,
): Record<Key, LimitCheckResult<number>> {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.fromEntries types its keys as strings, but they're the limits' own.
  return Object.fromEntries(
    keysOf(limitsByKey).map((key) => {
      const limits = limitsByKey[key];
      const result = limits
        ? valueCheck(limits, values[key], [...path, key])
        : { refusals: [], insideLimits: values[key] };
      return [key, result];
    }),
  ) as Record<Key, LimitCheckResult<number>>;
}

/** The record of each value inside its limits, and every value's refusals, in the order of the record's keys. */
export function recordCheck<T extends object>(resultByKey: {
  [Key in keyof T]: LimitCheckResult<T[Key]>;
}): LimitCheckResult<T> {
  const keys = keysOf(resultByKey);
  return {
    refusals: keys.flatMap((key) => resultByKey[key].refusals),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.fromEntries types its keys as strings, but they're T's own.
    insideLimits: Object.fromEntries(
      keys.map((key) => [key, resultByKey[key].insideLimits]),
    ) as T,
  };
}

/** A null value is refused too. */
export function refusalsUnlessInsideLimits(
  { min, max }: Limits,
  value: number | null,
  path: Path,
): Refusal<ScenarioRefusalReason>[] {
  return value === null || value < min || value > max
    ? [{ path, reason: { kind: "outsideLimits", limits: { min, max } } }]
    : [];
}

export const clamp = (value: number, { min, max }: Limits) =>
  Math.min(Math.max(value, min), max);

const keysOf = <T extends object>(object: T) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.keys types its keys as strings, but they're the object's own.
  Object.keys(object) as (keyof T)[];
