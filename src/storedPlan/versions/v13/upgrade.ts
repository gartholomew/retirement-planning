import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 12 had a `retired` field for each person. Version 13 calls it `isRetired`.
export const upgrade: Upgrade = {
  from: 12,
  apply: (storedPlan) => {
    const v12 = v12StoredPlan.safeParse(storedPlan);
    // A stored plan this can't read is left for the current schema to refuse.
    return v12.success ? { ...v12.data, schemaVersion: 13 } : storedPlan;
  },
};

const v12Person = z
  .looseObject({ retired: z.boolean() })
  .transform(({ retired, ...otherFields }) => ({
    ...otherFields,
    isRetired: retired,
  }));
const v12Plan = z.looseObject({
  householdProfile: z.looseObject({
    people: z.strictObject({ partnerA: v12Person, partnerB: v12Person }),
  }),
});
const v12StoredPlan = z.looseObject({
  plan: v12Plan,
  lastShare: z.looseObject({ plan: v12Plan }).nullable(),
});
