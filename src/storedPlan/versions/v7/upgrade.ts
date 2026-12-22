import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 7 records when the first unshared change was made. Version 6 didn't, so a plan changed since its last share
// counts as changed right after it, the earliest the change can have been.
export const upgrade: Upgrade = {
  from: 6,
  apply: (storedPlan) => {
    const v6 = v6StoredPlan.safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    if (!v6.success) return storedPlan;
    const { plan, lastShare } = v6.data;
    // Equal plans have equal text, since version 6 kept the plan itself as the plan as last shared, and no change it could
    // make reordered a plan's fields.
    const changedSinceLastShare =
      lastShare && JSON.stringify(plan) !== JSON.stringify(lastShare.plan);
    return {
      ...v6.data,
      schemaVersion: 7,
      firstUnsharedChangeAt: changedSinceLastShare ? lastShare.at : null,
    };
  },
};

const v6StoredPlan = z.looseObject({
  plan: z.unknown(),
  lastShare: z.looseObject({ at: z.number(), plan: z.unknown() }).nullable(),
});
