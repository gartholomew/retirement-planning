import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 10 keeps the time of the latest change to the plan. Version 9 kept no such time. The closest it has is the
// first unshared change's time or, without one, the last share's. A plan that was never shared has neither.
export const upgrade: Upgrade = {
  from: 9,
  apply: (storedPlan) => {
    const v9 = v9StoredPlan.safeParse(storedPlan);
    // A stored plan this can't read is left for the current schema to refuse.
    if (!v9.success) return storedPlan;
    const { lastShare } = v9.data;
    return {
      ...v9.data,
      schemaVersion: 10,
      latestChangeAt: lastShare
        ? (lastShare.firstUnsharedChangeAt ?? lastShare.at)
        : null,
    };
  },
};

const v9StoredPlan = z.looseObject({
  lastShare: z
    .looseObject({
      at: z.number(),
      // A version 9 plan link carries no such time.
      firstUnsharedChangeAt: z.number().nullable().optional(),
    })
    .nullable(),
});
