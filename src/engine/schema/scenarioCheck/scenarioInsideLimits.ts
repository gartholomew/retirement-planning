import { deathsOf } from "@/engine/schema/deaths";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import type { Scenario } from "@/engine/schema/scenario";
import {
  assumptionKnockOnChanges,
  assumptionLimitsWithoutOneTimeEvents,
} from "@/engine/schema/scenarioCheck/assumptions";
import {
  withKnockOnChangesApplied,
  type KnockOnChange,
} from "@/engine/schema/scenarioCheck/knockOnChanges";
import {
  leverKnockOnChanges,
  leverLimits,
} from "@/engine/schema/scenarioCheck/levers";
import {
  oneTimeEventKnockOnChanges,
  oneTimeEventLimits,
} from "@/engine/schema/scenarioCheck/oneTimeEvents";

/**
 * The scenario with no value outside its scenario limits, and the knock-on changes that took. A saved scenario comes
 * back with its id and name.
 */
export function scenarioInsideLimits<S extends Scenario>(
  profile: HouseholdProfile,
  scenario: S,
): { scenario: S; knockOnChanges: KnockOnChange[] } {
  // The death ages' limits leave out the one-time events, so a one-time event past a new death year has its year
  // changed rather than raising the death age.
  const leverAndAssumptionChanges = [
    ...leverKnockOnChanges(profile, scenario, leverLimits(profile)),
    ...assumptionKnockOnChanges(
      scenario.assumptions,
      assumptionLimitsWithoutOneTimeEvents(profile),
    ),
  ];
  const withLeversAndAssumptionsInside = withKnockOnChangesApplied(
    scenario,
    leverAndAssumptionChanges,
  );
  // Each one-time event's latest year comes from the death ages, once they're inside their limits.
  const oneTimeEventChanges = oneTimeEventKnockOnChanges(
    withLeversAndAssumptionsInside,
    oneTimeEventLimits(
      profile,
      deathsOf(profile, withLeversAndAssumptionsInside),
    ),
  );
  return {
    scenario: withKnockOnChangesApplied(
      withLeversAndAssumptionsInside,
      oneTimeEventChanges,
    ),
    knockOnChanges: [...leverAndAssumptionChanges, ...oneTimeEventChanges],
  };
}
