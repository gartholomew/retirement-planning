import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 8 kept the contribution room left in each RRSP and TFSA as `roomLeft`. Version 9 keeps it as
// `contributionRoomLeft`.
export const upgrade: Upgrade = {
  from: 8,
  apply: (storedPlan) => {
    const v8 = v8StoredPlan.safeParse(storedPlan);
    // A stored plan this can't read is left for the current schema to refuse.
    return v8.success ? { ...v8.data, schemaVersion: 9 } : storedPlan;
  },
};

const v8RegisteredAccount = z
  .looseObject({ roomLeft: z.number() })
  .transform(({ roomLeft, ...otherFields }) => ({
    ...otherFields,
    contributionRoomLeft: roomLeft,
  }));
const v8Person = z.looseObject({
  rrsp: v8RegisteredAccount,
  tfsa: v8RegisteredAccount,
});
const v8Plan = z.looseObject({
  householdProfile: z.looseObject({
    people: z.strictObject({ first: v8Person, second: v8Person }),
  }),
});
const v8StoredPlan = z.looseObject({
  plan: v8Plan,
  lastShare: z.looseObject({ plan: v8Plan }).nullable(),
});
