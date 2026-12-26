import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 7 kept the time of the first unshared change beside the last share, so a stored plan without a last share could
// have one. Version 8 keeps the time in the last share. Version 8 also refuses a passphrase key whose key or salt has
// another length than the planner makes. No upgrade can mend such a key, so it's left for the current schema to refuse.
export const upgrade: Upgrade = {
  from: 7,
  apply: (storedPlan) => {
    const v7 = v7StoredPlan.safeParse(storedPlan);
    // A stored plan this can't read is left for the current schema to refuse.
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
  // A version 7 plan link carries no such time, and `openStoredPlanFromLink` sets it to null after the upgrades. The
  // current schema refuses a browser's own copy whose last share has no time, not even null.
  firstUnsharedChangeAt: z.unknown().optional(),
});
