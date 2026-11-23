import { z } from "@/engine";

/** The stored plan's current version. A changed shape needs a new version, an upgrade from the last one and a fixture. */
export const SCHEMA_VERSION = 2;

interface Upgrade {
  /** Takes a stored plan at this version and returns it at the next. */
  from: number;
  upgrade: (storedPlan: unknown) => unknown;
}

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

/** One upgrade from each earlier version. */
export const upgrades: readonly Upgrade[] = [
  {
    from: 1,
    upgrade: (storedPlan) => {
      const v1 = v1StoredPlan.safeParse(storedPlan);
      // A plan this can't read is left for the current schema to refuse.
      return v1.success ? { ...v1.data, schemaVersion: 2 } : storedPlan;
    },
  },
];

/** Upgrades a stored plan from `fromVersion` to the current version, one version at a time. */
export function upgrade(storedPlan: unknown, fromVersion: number): unknown {
  let upgraded = storedPlan;
  for (let version = fromVersion; version < SCHEMA_VERSION; version++) {
    const next = upgrades.find(({ from }) => from === version);
    if (!next) throw new Error(`No upgrade from version ${String(version)}`);
    upgraded = next.upgrade(upgraded);
  }
  return upgraded;
}
