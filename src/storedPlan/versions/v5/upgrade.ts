import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 5 gives each prepayment and one-time cost an id, so a knock-on change can find one after another is dropped.
export const upgrade: Upgrade = {
  from: 4,
  apply: (storedPlan) => {
    const v4 = v4StoredPlan.safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    return v4.success ? { ...v4.data, schemaVersion: 5 } : storedPlan;
  },
};

// An id need only be unique within its list, so each one's index in its list serves.
const v4PrepaymentsOrCosts = z
  .array(z.looseObject({}))
  .transform((prepaymentsOrCosts) =>
    prepaymentsOrCosts.map((prepaymentOrCost, i) => ({
      id: String(i),
      ...prepaymentOrCost,
    })),
  );
const v4Plan = z.looseObject({
  scenarios: z.array(
    z.looseObject({
      mortgagePrepayments: v4PrepaymentsOrCosts,
      oneTimeCosts: v4PrepaymentsOrCosts,
    }),
  ),
});
const v4StoredPlan = z.looseObject({
  plan: v4Plan,
  lastShare: z.looseObject({ plan: v4Plan }).nullable(),
});
