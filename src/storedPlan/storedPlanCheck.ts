import {
  householdDraftCheck,
  repeatedIdRefusals,
  scenarioRefusals,
  schemaRefusals,
  type HouseholdDraftRefusalReason,
  type Refusal,
  type RepeatedIdRefusalReason,
  type ScenarioRefusalReason,
} from "@/engine";
import {
  balancesLastUpdatedRefusals,
  type BalancesLastUpdatedRefusalReason,
} from "@/storedPlan/balancesLastUpdated";
import {
  storedPlanSchema,
  type Plan,
  type StoredPlan,
} from "@/storedPlan/storedPlanSchema";

/** Why the planner refuses a value in a stored plan. */
export type StoredPlanRefusalReason =
  | HouseholdDraftRefusalReason
  | ScenarioRefusalReason
  | RepeatedIdRefusalReason
  | BalancesLastUpdatedRefusalReason;

/**
 * A stored plan's refusals, beside the stored plan, as docs/adr/0006-schemas-hold-type-facts-and-rules-return-refusals.md
 * explains.
 */
export interface StoredPlanCheckResult {
  refusals: Refusal<StoredPlanRefusalReason>[];
  /** null whenever there's a refusal. */
  storedPlan: StoredPlan | null;
}

/**
 * Every value in `data` the stored plan schema or one of the stored plan's rules refuses. Each refusal's path starts at
 * the stored plan.
 */
export function storedPlanCheck(data: unknown): StoredPlanCheckResult {
  // The rules read a stored plan, so they run only once the data passes the stored plan schema.
  const result = storedPlanSchema.safeParse(data);
  if (!result.success)
    return { refusals: schemaRefusals(result.error.issues), storedPlan: null };
  const { plan, balancesLastUpdated, lastShare } = result.data;
  const refusals = [
    ...planRefusals(plan, ["plan"]),
    ...balancesLastUpdatedRefusals(plan.householdProfile, balancesLastUpdated),
    ...(lastShare ? planRefusals(lastShare.plan, ["lastShare", "plan"]) : []),
  ];
  return { refusals, storedPlan: refusals.length === 0 ? result.data : null };
}

function planRefusals(
  { householdProfile, scenarios }: Plan,
  pathAbove: PropertyKey[],
): Refusal<StoredPlanRefusalReason>[] {
  const { balanceDate, ...householdDraft } = householdProfile;
  return [
    ...refusalsUnder(
      [...pathAbove, "householdProfile"],
      householdDraftCheck(householdDraft, balanceDate).refusals.map(
        ({ path, reason }) => ({ path: path.split("."), reason }),
      ),
    ),
    ...scenarios.flatMap((scenario, i) =>
      refusalsUnder(
        [...pathAbove, "scenarios", i],
        scenarioRefusals(householdProfile, scenario),
      ),
    ),
    // An action finds the saved scenario it changes by its id.
    ...repeatedIdRefusals(scenarios, [...pathAbove, "scenarios"]),
  ];
}

function refusalsUnder<Reason>(
  pathAbove: PropertyKey[],
  refusals: Refusal<Reason>[],
): Refusal<Reason>[] {
  return refusals.map(({ path, reason }) => ({
    path: [...pathAbove, ...path],
    reason,
  }));
}
