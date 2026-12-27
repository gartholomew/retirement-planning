/** Whether two values, of the kinds JSON can hold, have the same data. Their fields may be in different orders. */
export function holdsSameData(one: unknown, other: unknown): boolean {
  if (!isObject(one) || !isObject(other)) return one === other;
  const fields = Object.keys(one);
  return (
    fields.length === Object.keys(other).length &&
    fields.every((field) => holdsSameData(one[field], other[field]))
  );
}

/** Whether a value, of the kinds JSON can hold, is an object or an array. */
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
