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

export function refusalsUnlessEachInsideLimits<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  limitsByKey: Record<Key, Limits | null>,
  path: Path,
): Refusal[] {
  return valuesWithLimits(values, limitsByKey, path).flatMap(
    ({ limits, value, path: valuePath }) =>
      refusalsUnlessInsideLimits(limits, value, valuePath),
  );
}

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

/** A copy of `values`, in which each value with limits is changed to its nearest limit. */
export function valuesInsideLimits<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  limitsByKey: Record<Key, Limits | null>,
): Record<Key, number> {
  const inside = { ...values };
  for (const key of keysOf(limitsByKey)) {
    const limits = limitsByKey[key];
    if (limits) inside[key] = clamp(values[key], limits);
  }
  return inside;
}

export const clamp = (value: number, { min, max }: Limits) =>
  Math.min(Math.max(value, min), max);

/** Each value whose limits aren't null, with those limits and the value's path. */
function valuesWithLimits<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  limitsByKey: Record<Key, Limits | null>,
  path: Path,
): { value: number; limits: Limits; path: Path }[] {
  return keysOf(limitsByKey).flatMap((key) => {
    const limits = limitsByKey[key];
    return limits ? [{ value: values[key], limits, path: [...path, key] }] : [];
  });
}
