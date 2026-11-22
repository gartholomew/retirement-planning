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
