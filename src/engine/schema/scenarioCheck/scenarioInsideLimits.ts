import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import type { Scenario } from "@/engine/schema/scenario";
import { assumptionKnockOnChanges } from "@/engine/schema/scenarioCheck/assumptions";
import {
  withKnockOnChangesApplied,
  type KnockOnChange,
} from "@/engine/schema/scenarioCheck/knockOnChanges";
import { leverKnockOnChanges } from "@/engine/schema/scenarioCheck/levers";
import { scenarioLimits } from "@/engine/schema/scenarioCheck/scenarioLimits";

/**
 * The scenario with its levers and assumptions inside their scenario limits, and the knock-on changes that took. A
 * saved scenario comes back with its id and name.
 */
export function scenarioInsideLimits<S extends Scenario>(
  profile: HouseholdProfile,
  scenario: S,
): { scenario: S; knockOnChanges: KnockOnChange[] } {
  const limits = scenarioLimits(profile, scenario);
  const knockOnChanges = [
    ...leverKnockOnChanges(profile, scenario, limits),
    ...assumptionKnockOnChanges(scenario.assumptions, limits.assumptions),
  ];
  return {
    scenario: withKnockOnChangesApplied(scenario, knockOnChanges),
    knockOnChanges,
  };
}
