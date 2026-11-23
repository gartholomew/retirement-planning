import { z } from "@/engine";
import type { Upgrade } from "@/plan/migrations";

// Version 3 moved each lever's, assumption's and one-time event's limits out of the stored shape. Every plan version 2
// opens still fits them, so only the number changes.
export const upgrade: Upgrade = {
  from: 2,
  apply: (storedPlan) => {
    const v2 = z.looseObject({}).safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    return v2.success ? { ...v2.data, schemaVersion: 3 } : storedPlan;
  },
};
