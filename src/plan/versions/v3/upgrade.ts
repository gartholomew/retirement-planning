import { perPartner, z, type Partner } from "@/engine";
import type { Upgrade } from "@/plan/migrations";

// Version 3 moved each lever's, assumption's and one-time event's limits out of the stored shape, and limited a
// working person's part-time pay to their career pay. Every plan version 2 opens fits version 3's limits but that one,
// which this lowers to fit.
export const upgrade: Upgrade = {
  from: 2,
  apply: (storedPlan) => {
    const v2 = v2StoredPlan.safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    return v2.success ? { ...v2.data, schemaVersion: 3 } : storedPlan;
  },
};

const v2Plan = z
  .looseObject({
    householdProfile: z.looseObject({
      people: perPartner(
        z.looseObject({ retired: z.boolean(), pay: z.number() }),
      ),
    }),
    scenarios: z.array(
      z.looseObject({
        people: perPartner(z.looseObject({ partTimePay: z.number() })),
      }),
    ),
  })
  .transform((plan) => ({
    ...plan,
    scenarios: plan.scenarios.map((scenario) => {
      const leversWithinCareerPay = (partner: Partner) => {
        const levers = scenario.people[partner];
        const { retired, pay } = plan.householdProfile.people[partner];
        // Someone retired is paid their household profile's part-time pay, so theirs has no limit.
        if (retired) return levers;
        // Version 3's highest: their career pay, rounded down to the slider's $1,000 steps.
        const highest = Math.floor(pay / 1_000) * 1_000;
        return {
          ...levers,
          partTimePay: Math.min(levers.partTimePay, highest),
        };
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
