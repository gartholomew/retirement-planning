import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import type { Scenario } from "@/engine/schema/scenario";
import { assumptionKnockOnChanges } from "@/engine/schema/scenarioCheck/assumptions";
import {
  withKnockOnChangesApplied,
  type KnockOnChange,
} from "@/engine/schema/scenarioCheck/knockOnChanges";
import { leverKnockOnChanges } from "@/engine/schema/scenarioCheck/levers";
import { oneTimeEventKnockOnChanges } from "@/engine/schema/scenarioCheck/oneTimeEvents";
import { scenarioLimits } from "@/engine/schema/scenarioCheck/scenarioLimits";

/**
 * The scenario with no value outside its scenario limits, and the knock-on changes that took. A saved scenario comes
 * back with its id and name.
 */
export function scenarioInsideLimits<S extends Scenario>(
  profile: HouseholdProfile,
  scenario: S,
): { scenario: S; knockOnChanges: KnockOnChange[] } {
  // So that a one-time event past a new death year has its year changed rather than raising the death age, the levers
  // and assumptions come inside the scenario limits of the scenario without its one-time events.
  const withoutOneTimeEvents = {
    ...scenario,
    equityPayout: null,
    mortgagePrepayments: [],
    oneTimeCosts: [],
  };
  const leverAndAssumptionLimits = scenarioLimits(
    profile,
    withoutOneTimeEvents,
  );
  const leverAndAssumptionChanges = [
    ...leverKnockOnChanges(profile, scenario, leverAndAssumptionLimits),
    ...assumptionKnockOnChanges(
      scenario.assumptions,
      leverAndAssumptionLimits.assumptions,
    ),
  ];
  const withLeversAndAssumptionsInside = withKnockOnChangesApplied(
    scenario,
    leverAndAssumptionChanges,
  );
  // Each one-time event's latest year comes from the death ages, once they're inside their limits.
  const oneTimeEventChanges = oneTimeEventKnockOnChanges(
    withLeversAndAssumptionsInside,
    scenarioLimits(profile, withLeversAndAssumptionsInside),
  );
  return {
    scenario: withKnockOnChangesApplied(
      withLeversAndAssumptionsInside,
      oneTimeEventChanges,
    ),
    knockOnChanges: [...leverAndAssumptionChanges, ...oneTimeEventChanges],
  };
}
