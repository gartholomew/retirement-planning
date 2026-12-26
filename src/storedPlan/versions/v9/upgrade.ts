import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 9 keeps the time of the latest change to the plan. Version 8 kept no such time. The closest it has is the first
// unshared change's time or, without one, the last share's. A plan that was never shared has neither.
export const upgrade: Upgrade = {
  from: 8,
  apply: (storedPlan) => {
    const v8 = v8StoredPlan.safeParse(storedPlan);
    // A stored plan this can't read is left for the current schema to refuse.
    if (!v8.success) return storedPlan;
    const { lastShare } = v8.data;
    return {
      ...v8.data,
      schemaVersion: 9,
      latestChangeAt: lastShare
        ? (lastShare.firstUnsharedChangeAt ?? lastShare.at)
        : null,
    };
  },
};

const v8StoredPlan = z.looseObject({
  lastShare: z
    .looseObject({
      at: z.number(),
      // A version 8 plan link carries no such time.
      firstUnsharedChangeAt: z.number().nullable().optional(),
    })
    .nullable(),
});
