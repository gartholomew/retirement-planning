import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 11 kept each partner's values under `first` and `second`. Version 12 keeps them under `partnerA` and
// `partnerB`, which can't be read as the order of their deaths. An equity payout's holder changes the same way.
export const upgrade: Upgrade = {
  from: 11,
  apply: (storedPlan) => {
    const v11 = v11StoredPlan.safeParse(storedPlan);
    // A stored plan this can't read is left for the current schema to refuse.
    return v11.success ? { ...v11.data, schemaVersion: 12 } : storedPlan;
  },
};

const v11PerPartner = z
  .strictObject({ first: z.unknown(), second: z.unknown() })
  .transform(({ first, second }) => ({ partnerA: first, partnerB: second }));
const v11Holder = z
  .enum(["first", "second"])
  .transform((holder) => (holder === "first" ? "partnerA" : "partnerB"));
const v11Plan = z.looseObject({
  householdProfile: z.looseObject({ people: v11PerPartner }),
  scenarios: z.array(
    z.looseObject({
      levers: z.looseObject({ people: v11PerPartner }),
      assumptions: z.looseObject({ deathAges: v11PerPartner }),
      oneTimeEvents: z.looseObject({
        equityPayout: z.looseObject({ holder: v11Holder }).nullable(),
      }),
    }),
  ),
});
const v11StoredPlan = z.looseObject({
  plan: v11Plan,
  // A stored plan built from a plan link has no balances last updated until its upgrades are done.
  balancesLastUpdated: z.looseObject({ people: v11PerPartner }).optional(),
  lastShare: z.looseObject({ plan: v11Plan }).nullable(),
});
