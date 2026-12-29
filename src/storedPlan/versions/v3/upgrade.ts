import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 3 moved the scenario limits out of the stored shape, and capped a working person's part-time pay at their
// career pay. Version 2 plans meet every other version 3 limit, so this only lowers part-time pay above career pay.
export const upgrade: Upgrade = {
  from: 2,
  apply: (storedPlan) => {
    const v2 = v2StoredPlan.safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    return v2.success ? { ...v2.data, schemaVersion: 3 } : storedPlan;
  },
};

const v2Person = z.looseObject({ retired: z.boolean(), pay: z.number() });
const v2Levers = z.looseObject({ partTimePay: z.number() });
const v2Plan = z
  .looseObject({
    householdProfile: z.looseObject({
      people: z.strictObject({ first: v2Person, second: v2Person }),
    }),
    scenarios: z.array(
      z.looseObject({
        people: z.strictObject({ first: v2Levers, second: v2Levers }),
      }),
    ),
  })
  .transform((plan) => ({
    ...plan,
    scenarios: plan.scenarios.map((scenario) => {
      const leversWithinCareerPay = (partner: "first" | "second") => {
        const levers = scenario.people[partner];
        const { retired, pay } = plan.householdProfile.people[partner];
        // Someone retired is paid their household profile's part-time pay, so theirs has no limit.
        if (retired) return levers;
        return { ...levers, partTimePay: Math.min(levers.partTimePay, pay) };
      };
      return {
        ...scenario,
        people: {
          first: leversWithinCareerPay("first"),
          second: leversWithinCareerPay("second"),
        },
      };
    }),
  }));

const v2StoredPlan = z.looseObject({
  plan: v2Plan,
  lastShare: z.looseObject({ plan: v2Plan }).nullable(),
});
