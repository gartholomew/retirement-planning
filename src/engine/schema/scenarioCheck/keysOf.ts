export const keysOf = <T extends object>(object: T) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.keys types its keys as strings, but they're the object's own.
  Object.keys(object) as (keyof T)[];
