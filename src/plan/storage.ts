import { z } from "@/engine";
import { SCHEMA_VERSION, upgrade } from "@/plan/migrations";
import { storedPlanSchema, type StoredPlan } from "@/plan/storedPlanSchema";

/** What a load finds: no copy of the plan, or one that opened, is from a newer version, or was refused. */
export type PlanCopy =
  | { status: "none" }
  | { status: "opened"; storedPlan: StoredPlan }
  | { status: "newer" }
  | { status: "refused" };

/** The load boundary: the wrapper and version, then each upgrade in turn, then the current schema. */
export function openStoredPlan(
  data: unknown,
): Exclude<PlanCopy, { status: "none" }> {
  const wrapper = z
    .looseObject({ schemaVersion: z.int().min(1) })
    .safeParse(data);
  if (!wrapper.success) return { status: "refused" };
  const { schemaVersion } = wrapper.data;
  if (schemaVersion > SCHEMA_VERSION) return { status: "newer" };
  const result = storedPlanSchema.safeParse(upgrade(data, schemaVersion));
  return result.success
    ? { status: "opened", storedPlan: result.data }
    : { status: "refused" };
}

/** Opens the plan this browser keeps. A refused copy is left as it was. */
export function loadPlan(storage: Pick<Storage, "getItem">): PlanCopy {
  const text = storage.getItem(STORAGE_KEY);
  if (text === null) return { status: "none" };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { status: "refused" };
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

const STORAGE_KEY = "plan";
