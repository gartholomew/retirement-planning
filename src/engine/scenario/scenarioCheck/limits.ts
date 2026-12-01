import { keysOf } from "@/engine/scenario/scenarioCheck/keysOf";

/** The lowest and highest a value can take. */
export interface Limits {
  min: number;
  max: number;
}

export type Path = PropertyKey[];

/** A value the scenario can't hold: where it is, and why. */
export interface Refusal {
  path: Path;
  message: string;
}

/** A value checked against its limits: the refusals of any part of it, and the value brought back inside them. */
export interface LimitCheck<T> {
  refusals: Refusal[];
  insideLimits: T;
}

/** A value outside its limits is refused, and changes to its nearest limit. */
export function valueCheck(
  limits: Limits,
  value: number,
  path: Path,
): LimitCheck<number> {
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
): Record<Key, LimitCheck<number>> {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.fromEntries types its keys as strings, but they're the limits' own.
  return Object.fromEntries(
    keysOf(limitsByKey).map((key) => {
      const limits = limitsByKey[key];
      const check = limits
        ? valueCheck(limits, values[key], [...path, key])
        : passedCheck(values[key]);
      return [key, check];
    }),
  ) as Record<Key, LimitCheck<number>>;
}

/** The record of each value inside its limits, and every value's refusals, in the order of the record's keys. */
export function recordCheck<T extends object>(checkByKey: {
  [Key in keyof T]: LimitCheck<T[Key]>;
}): LimitCheck<T> {
  const keys = keysOf(checkByKey);
  return {
    refusals: keys.flatMap((key) => checkByKey[key].refusals),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.fromEntries types its keys as strings, but they're T's own.
    insideLimits: Object.fromEntries(
      keys.map((key) => [key, checkByKey[key].insideLimits]),
    ) as T,
  };
}

/** Each item's refusals, in order, and the items inside their limits, leaving out each one dropped as null. */
export function listCheck<T>(checks: LimitCheck<T | null>[]): LimitCheck<T[]> {
  return {
    refusals: checks.flatMap(({ refusals }) => refusals),
    insideLimits: checks.flatMap(({ insideLimits }) =>
      insideLimits === null ? [] : [insideLimits],
    ),
  };
}

/** A value with no refusals, left as it is. */
export const passedCheck = <T>(value: T): LimitCheck<T> => ({
  refusals: [],
  insideLimits: value,
});

/** A null value is refused too. */
export function refusalsUnlessInsideLimits(
  { min, max }: Limits,
  value: number | null,
  path: Path,
): Refusal[] {
  return value === null || value < min || value > max
    ? [{ path, message: `From ${String(min)} to ${String(max)}` }]
    : [];
}

export const clamp = (value: number, { min, max }: Limits) =>
  Math.min(Math.max(value, min), max);
