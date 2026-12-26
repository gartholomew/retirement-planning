import type { StoredPlan } from "@/storedPlan/storedPlanSchema";

export type UnsharedChange =
  { kind: "household" } | { kind: "scenario"; name: string };

/**
 * What differs between the plan and the plan as last shared: the household once, however much of it differs, and each
 * scenario added, changed or deleted once. A deleted scenario has the name it was shared with, and any other scenario has
 * its current name. A plan that was never shared has no unshared changes, since there's no last share to compare it with.
 */
export function unsharedChangesOf({
  plan,
  lastShare,
}: StoredPlan): UnsharedChange[] {
  if (!lastShare) return [];
  const { householdProfile, scenarios } = plan;
  const sharedPlan = lastShare.plan;
  const addedOrChangedScenarios = scenarios.filter(
    (scenario) =>
      !holdsSameData(
        scenario,
        sharedPlan.scenarios.find(({ id }) => id === scenario.id),
      ),
  );
  const deletedScenarios = sharedPlan.scenarios.filter(
    (sharedScenario) => !scenarios.some(({ id }) => id === sharedScenario.id),
  );
  return [
    ...(holdsSameData(householdProfile, sharedPlan.householdProfile)
      ? []
      : [{ kind: "household" } as const]),
    ...[...addedOrChangedScenarios, ...deletedScenarios].map(
      ({ name }) => ({ kind: "scenario", name }) as const,
    ),
  ];
}

/**
 * A stored plan just changed, with the time of its first unshared change brought up to date. The first change keeps its
 * time until the plan is shared or every change is undone.
 */
export function updateFirstUnsharedChangeAt(
  storedPlan: StoredPlan,
  changedAt: number,
): StoredPlan {
  const { lastShare } = storedPlan;
  if (!lastShare) return storedPlan;
  const firstUnsharedChangeAt =
    unsharedChangesOf(storedPlan).length === 0
      ? null
      : // A change comes before the recorded first one only when the clock was ahead and has been set back. The recorded
        // time is then wrong, and could put off the share reminder.
        Math.min(lastShare.firstUnsharedChangeAt ?? changedAt, changedAt);
  return { ...storedPlan, lastShare: { ...lastShare, firstUnsharedChangeAt } };
}

/** Whether two values, of the kinds JSON can hold, have the same data. Their fields may be in different orders. */
function holdsSameData(one: unknown, other: unknown): boolean {
  if (!isObject(one) || !isObject(other)) return one === other;
  const fields = Object.keys(one);
  return (
    fields.length === Object.keys(other).length &&
    fields.every((field) => holdsSameData(one[field], other[field]))
  );
}

/** Whether a value, of the kinds JSON can hold, is an object or an array. */
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
