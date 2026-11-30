import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import type { Scenario } from "@/engine/schema/scenario";
import { assumptionsInsideLimits } from "@/engine/schema/scenarioCheck/assumptions";
import {
  knockOnChangesBetween,
  type KnockOnChange,
  type ScenarioWithDropped,
} from "@/engine/schema/scenarioCheck/knockOnChanges";
import { leversInsideLimits } from "@/engine/schema/scenarioCheck/levers";
import { oneTimeEventsInsideLimits } from "@/engine/schema/scenarioCheck/oneTimeEvents";
import { scenarioLimits } from "@/engine/schema/scenarioCheck/scenarioLimits";

/**
 * The scenario with no value outside its scenario limits, and the knock-on changes that took. A saved scenario comes
 * back with its id and name.
 */
export function scenarioInsideLimits<S extends Scenario>(
  profile: HouseholdProfile,
  scenario: S,
): { scenario: S; knockOnChanges: KnockOnChange[] } {
  const withDropped = scenarioWithDropped(profile, scenario);
  return {
    scenario: { ...scenario, ...withoutDropped(withDropped) },
    knockOnChanges: knockOnChangesBetween(scenario, withDropped),
  };
}

// Takes a plain scenario, not a saved one: spreading a generic type skips the check on each value written.
function scenarioWithDropped(
  profile: HouseholdProfile,
  scenario: Scenario,
): ScenarioWithDropped {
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
  const withLeversAndAssumptionsInside = {
    ...scenario,
    ...leversInsideLimits(profile, scenario, leverAndAssumptionLimits),
    assumptions: assumptionsInsideLimits(
      scenario.assumptions,
      leverAndAssumptionLimits.assumptions,
    ),
  };
  // Each one-time event's latest year comes from the death ages, once they're inside their limits.
  return {
    ...withLeversAndAssumptionsInside,
    ...oneTimeEventsInsideLimits(
      withLeversAndAssumptionsInside,
      scenarioLimits(profile, withLeversAndAssumptionsInside),
    ),
  };
}

function withoutDropped(scenario: ScenarioWithDropped): Scenario {
  return {
    ...scenario,
    mortgagePrepayments: scenario.mortgagePrepayments.filter(
      (prepayment) => prepayment !== null,
    ),
    oneTimeCosts: scenario.oneTimeCosts.filter((cost) => cost !== null),
  };
}
