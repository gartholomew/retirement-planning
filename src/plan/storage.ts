import { z } from "@/engine";
import { SCHEMA_VERSION, upgrade } from "@/plan/migrations";
import { storedPlanSchema, type StoredPlan } from "@/plan/storedPlanSchema";

export type OpenOutcome =
  | { kind: "opened"; storedPlan: StoredPlan }
  | { kind: "newer" }
  | { kind: "refused" };

/** The load boundary: the wrapper and version, then each upgrade in turn, then the current schema. */
export function openStoredPlan(data: unknown): OpenOutcome {
  const wrapper = z
    .looseObject({ schemaVersion: z.int().min(1) })
    .safeParse(data);
  if (!wrapper.success) return { kind: "refused" };
  const { schemaVersion } = wrapper.data;
  if (schemaVersion > SCHEMA_VERSION) return { kind: "newer" };
  const result = storedPlanSchema.safeParse(upgrade(data, schemaVersion));
  return result.success
    ? { kind: "opened", storedPlan: result.data }
    : { kind: "refused" };
}

const STORAGE_KEY = "plan";

/** Opens the plan this browser keeps, or null when it keeps none. A refused copy is left as it was. */
export function loadPlan(
  storage: Pick<Storage, "getItem">,
): OpenOutcome | null {
  const text = storage.getItem(STORAGE_KEY);
  if (text === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { kind: "refused" };
  }
  return openStoredPlan(data);
}

/** Throws rather than write a plan the next load would refuse. */
export function savePlan(
  storage: Pick<Storage, "setItem">,
  storedPlan: StoredPlan,
) {
  storage.setItem(
    STORAGE_KEY,
    JSON.stringify(storedPlanSchema.parse(storedPlan)),
  );
}
