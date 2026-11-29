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

/** Each value outside its range, skipping any value with no range. */
export function rangeRefusals<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  ranges: Record<Key, Range | null>,
  path: Path,
): Refusal[] {
  return keysOf(ranges).flatMap((key) => {
    const range = ranges[key];
    return range ? refusalsIfOutside(range, values[key], [...path, key]) : [];
  });
}

/** A refusal for a value that's null or outside its range. */
export function refusalsIfOutside(
  { min, max }: Range,
  value: number | null,
  path: Path,
): Refusal[] {
  return value === null || value < min || value > max
    ? [{ path, message: `From ${String(min)} to ${String(max)}` }]
    : [];
}

const keysOf = <T extends object>(object: T) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.keys types its keys as strings, but they're the object's own.
  Object.keys(object) as (keyof T)[];
