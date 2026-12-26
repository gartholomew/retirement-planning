import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 7 kept the time of the first unshared change beside the last share, so a plan that was never shared could have
// one. Version 8 keeps the time in the last share. Version 8 also refuses a passphrase key or salt of another length than
// the planner derives. No upgrade can mend such a key, so it's left for the current schema to refuse.
export const upgrade: Upgrade = {
  from: 7,
  apply: (storedPlan) => {
    const v7 = v7StoredPlan.safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    if (!v7.success) return storedPlan;
    const { lastShare, firstUnsharedChangeAt, ...otherFields } = v7.data;
    return {
      ...otherFields,
      schemaVersion: 8,
      lastShare: lastShare && { ...lastShare, firstUnsharedChangeAt },
    };
  },
};

const v7StoredPlan = z.looseObject({
  lastShare: z.looseObject({}).nullable(),
  // Missing from a plan opened from a version 7 plan link. The current schema refuses a last share without it.
  firstUnsharedChangeAt: z.unknown().optional(),
});
