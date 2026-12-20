import type { Refusal } from "@/engine/refusal";

/** An id an earlier item in the same list has. */
export interface RepeatedIdRefusalReason {
  kind: "repeatedId";
}

/** A refusal for each item in the list at `path` with an id an earlier item in it has. */
export function repeatedIdRefusals(
  list: { id: string }[],
  path: PropertyKey[],
): Refusal<RepeatedIdRefusalReason>[] {
  return list.flatMap(({ id }, i) =>
    list.findIndex((other) => other.id === id) === i
      ? []
      : [{ path: [...path, i, "id"], reason: { kind: "repeatedId" } }],
  );
}
