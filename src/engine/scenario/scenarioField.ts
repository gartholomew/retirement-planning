import type { FieldPath, HouseholdProfile } from "@/engine/householdProfile";
import type { Refusal } from "@/engine/refusal";
import type { Scenario } from "@/engine/scenario/scenario";
import {
  scenarioLimits,
  scenarioRefusals,
  type Limits,
  type ScenarioLimits,
  type ScenarioRefusalReason,
} from "@/engine/scenario/scenarioCheck";

/** A lever or an assumption in a scenario. */
export interface ScenarioField<S extends Scenario> {
  limits: Limits;
  value: number;
  /** The scenario with the field at another value. A saved scenario keeps its id and name. */
  scenarioWith: (value: number) => S;
  /**
   * Why the planner refuses the scenario with the field at another value, or undefined if it takes it: the field's own
   * refusal, or another value's when the field has none.
   */
  refusalOf: (value: number) => Refusal<ScenarioRefusalReason> | undefined;
}

/** The lever or assumption at a path. null when it doesn't apply, such as the retirement date of someone already retired. */
export function scenarioField<S extends Scenario>(
  householdProfile: HouseholdProfile,
  scenario: S,
  path: ScenarioFieldPath,
): ScenarioField<S> | null {
  const keys = path.split(".");
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- The path's type leads only to limits, or to null where a field doesn't apply.
  const limits = valueAt(
    scenarioLimits(householdProfile, scenario),
    keys,
  ) as Limits | null;
  // The limits on levers and assumptions are laid out like the scenario, so the same keys lead to the field's value.
  const value = valueAt(scenario, keys);
  if (limits === null || typeof value !== "number") return null;
  const scenarioWith = (newValue: number) =>
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Only the field's number changes, so it's still an S.
    replaceValueAt(scenario, keys, newValue) as S;
  return {
    limits,
    value,
    scenarioWith,
    refusalOf: (newValue) => {
      const refusals = scenarioRefusals(
        householdProfile,
        scenarioWith(newValue),
      );
      return (
        refusals.find((refusal) => refusal.path.join(".") === path) ??
        refusals[0]
      );
    },
  };
}

/**
 * The path of a value with scenario limits, such as `levers.people.partnerA.plannedRetirementYear`. A one-time event's
 * limits aren't laid out like the scenario, so its path wouldn't lead to its value.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/80): shortcut: leaves out a prepayment's fields; look them up here too.
// TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: leaves out the equity payout's fields; look them up here too.
// TODO(https://github.com/gartholomew/retirement-planning/issues/83): shortcut: leaves out a one-time cost's fields; look them up here too.
export type ScenarioFieldPath = FieldPath<
  Omit<ScenarioLimits, "oneTimeEvents">,
  Limits
>;

/** What the keys lead down to in a scenario or its limits. */
const valueAt = (part: unknown, keys: string[]): unknown =>
  keys.reduce((inner, key) => asRecord(inner)[key], part);

/** The part of a scenario with a new value where the keys lead down to. */
function replaceValueAt(
  part: unknown,
  [key, ...innerKeys]: string[],
  value: number,
): unknown {
  if (key === undefined) return value;
  const record = asRecord(part);
  return { ...record, [key]: replaceValueAt(record[key], innerKeys, value) };
}

const asRecord = (part: unknown) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Every key of a ScenarioFieldPath but its last leads to a record, in the scenario and in its limits.
  part as Record<string, unknown>;
