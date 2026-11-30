export interface Range {
  min: number;
  max: number;
}

export type Path = PropertyKey[];

/** A value the scenario can't hold: where it is, and why. */
export interface Refusal {
  path: Path;
  message: string;
}

export function refusalsUnlessEachInRange<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  ranges: Record<Key, Range | null>,
  path: Path,
): Refusal[] {
  return valuesWithRanges(values, ranges, path).flatMap(
    ({ range, value, path: valuePath }) =>
      refusalsUnlessInRange(range, value, valuePath),
  );
}

/** A null value isn't in range either. */
export function refusalsUnlessInRange(
  { min, max }: Range,
  value: number | null,
  path: Path,
): Refusal[] {
  return value === null || value < min || value > max
    ? [{ path, message: `From ${String(min)} to ${String(max)}` }]
    : [];
}

/** Each value whose range isn't null, with that range and the value's path. */
export function valuesWithRanges<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  ranges: Record<Key, Range | null>,
  path: Path,
): { value: number; range: Range; path: Path }[] {
  return keysOf(ranges).flatMap((key) => {
    const range = ranges[key];
    return range ? [{ value: values[key], range, path: [...path, key] }] : [];
  });
}

const keysOf = <T extends object>(object: T) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.keys types its keys as strings, but they're the object's own.
  Object.keys(object) as (keyof T)[];
