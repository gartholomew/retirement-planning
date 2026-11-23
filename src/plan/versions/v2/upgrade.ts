import { z } from "@/engine";
import type { Upgrade } from "@/plan/migrations";

// Version 1 called the headline `solveFor`, and held "spending", "date" or "none".
const headlineOfSolveFor = {
  spending: "sustainableSpending",
  date: "earliestRetirementDate",
  none: null,
} as const;
const v1Plan = z.looseObject({
  scenarios: z.array(
    z
      .looseObject({ solveFor: z.enum(["spending", "date", "none"]) })
      .transform(({ solveFor, ...scenario }) => ({
        ...scenario,
        headline: headlineOfSolveFor[solveFor],
      })),
  ),
});
const v1StoredPlan = z.looseObject({
  plan: v1Plan,
  lastShare: z.looseObject({ plan: v1Plan }).nullable(),
});

export const upgrade: Upgrade = {
  from: 1,
  apply: (storedPlan) => {
    const v1 = v1StoredPlan.safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    return v1.success ? { ...v1.data, schemaVersion: 2 } : storedPlan;
  },
};
