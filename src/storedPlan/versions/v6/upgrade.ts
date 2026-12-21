import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 5 kept each scenario's levers and one-time events at its top level. Version 6 keeps a scenario's levers in
// `levers` and its one-time events in `oneTimeEvents`. Version 6 also calls the headline solved for `solvedFor`, not
// `headline`.
export const upgrade: Upgrade = {
  from: 5,
  apply: (storedPlan) => {
    const v5 = v5StoredPlan.safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    return v5.success ? { ...v5.data, schemaVersion: 6 } : storedPlan;
  },
};

const v5Scenario = z
  .looseObject({
    headline: z.unknown(),
    retirementSpending: z.unknown(),
    people: z.unknown(),
    equityPayout: z.unknown(),
    mortgagePrepayments: z.unknown(),
    oneTimeCosts: z.unknown(),
  })
  .transform(
    ({
      headline,
      retirementSpending,
      people,
      equityPayout,
      mortgagePrepayments,
      oneTimeCosts,
      ...scenario
    }) => ({
      ...scenario,
      levers: { solvedFor: headline, retirementSpending, people },
      oneTimeEvents: { equityPayout, mortgagePrepayments, oneTimeCosts },
    }),
  );
const v5Plan = z.looseObject({ scenarios: z.array(v5Scenario) });
const v5StoredPlan = z.looseObject({
  plan: v5Plan,
  lastShare: z.looseObject({ plan: v5Plan }).nullable(),
});
