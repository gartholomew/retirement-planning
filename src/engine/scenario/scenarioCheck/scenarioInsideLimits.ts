import type { HouseholdProfile } from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario/scenario";
import { assumptionsInsideLimits } from "@/engine/scenario/scenarioCheck/assumptions";
import {
  knockOnChangesBetween,
  type KnockOnChange,
} from "@/engine/scenario/scenarioCheck/knockOnChanges";
import { leversInsideLimits } from "@/engine/scenario/scenarioCheck/levers";
import { oneTimeEventsInsideLimits } from "@/engine/scenario/scenarioCheck/oneTimeEvents";
import { scenarioLimits } from "@/engine/scenario/scenarioCheck/scenarioLimits";

/**
 * The scenario with no value outside its scenario limits, and the knock-on changes that took. A saved scenario comes
 * back with its id and name.
 */
export function scenarioInsideLimits<S extends Scenario>(
  profile: HouseholdProfile,
  scenario: S,
): { scenario: S; knockOnChanges: KnockOnChange[] } {
  const insideLimits = plainScenarioInsideLimits(profile, scenario);
  return {
    scenario: { ...scenario, ...insideLimits },
    knockOnChanges: knockOnChangesBetween(scenario, insideLimits),
  };
}

// Takes a plain scenario, not a saved one: spreading a generic type skips the check on each value written.
function plainScenarioInsideLimits(
  profile: HouseholdProfile,
  scenario: Scenario,
): Scenario {
  // So that a one-time event past a new death year has its year changed rather than raising the death age, the levers
  // and assumptions come inside the scenario limits of the scenario without its one-time events.
  const withoutOneTimeEvents = {
    ...scenario,
    oneTimeEvents: {
      equityPayout: null,
      mortgagePrepayments: [],
      oneTimeCosts: [],
    },
  };
  const limitsWithoutOneTimeEvents = scenarioLimits(
    profile,
    withoutOneTimeEvents,
  );
  const withLeversAndAssumptionsInside = {
    ...scenario,
    levers: leversInsideLimits(
      profile,
      scenario.levers,
      limitsWithoutOneTimeEvents.levers,
    ),
    assumptions: assumptionsInsideLimits(
      scenario.assumptions,
      limitsWithoutOneTimeEvents.assumptions,
    ),
  };
  // Each one-time event's latest year comes from the death ages, once they're inside their limits.
  return {
    ...withLeversAndAssumptionsInside,
    oneTimeEvents: oneTimeEventsInsideLimits(
      withLeversAndAssumptionsInside.oneTimeEvents,
      scenarioLimits(profile, withLeversAndAssumptionsInside).oneTimeEvents,
    ),
  };
}
