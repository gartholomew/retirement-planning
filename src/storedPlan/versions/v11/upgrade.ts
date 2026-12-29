import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 11 keeps each RRSP's and TFSA's contribution room as the CRA shows it, and the contributions the CRA hasn't
// subtracted yet. Version 10 kept only the contribution room left. It becomes the stated contribution room, with $0 of
// uncounted contributions.
export const upgrade: Upgrade = {
  from: 10,
  apply: (storedPlan) => {
    const v10 = v10StoredPlan.safeParse(storedPlan);
    // A stored plan this can't read is left for the current schema to refuse.
    return v10.success ? { ...v10.data, schemaVersion: 11 } : storedPlan;
  },
};

const v10RegisteredAccount = z
  .looseObject({ contributionRoomLeft: z.number() })
  .transform(({ contributionRoomLeft, ...otherFields }) => ({
    ...otherFields,
    statedContributionRoom: contributionRoomLeft,
    uncountedContributions: 0,
  }));
const v10Person = z.looseObject({
  rrsp: v10RegisteredAccount,
  tfsa: v10RegisteredAccount,
});
const v10Plan = z.looseObject({
  householdProfile: z.looseObject({
    people: z.strictObject({ first: v10Person, second: v10Person }),
  }),
});
const v10StoredPlan = z.looseObject({
  plan: v10Plan,
  lastShare: z.looseObject({ plan: v10Plan }).nullable(),
});
