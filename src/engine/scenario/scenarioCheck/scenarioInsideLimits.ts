import { deathAgeToDieIn } from "@/engine/deathAge";
import { eachPartner, type HouseholdProfile } from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario/scenario";
import {
  assumptionLimits,
  assumptionsCheck,
} from "@/engine/scenario/scenarioCheck/assumptions";
import {
  knockOnChangesBetween,
  type KnockOnChange,
} from "@/engine/scenario/scenarioCheck/knockOnChanges";
import {
  leverLimits,
  leversCheck,
} from "@/engine/scenario/scenarioCheck/levers";
import { oneTimeEventsCheck } from "@/engine/scenario/scenarioCheck/oneTimeEvents";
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
  const { people, balanceDate } = profile;
  // So that a one-time event past a new death year has its year changed rather than raising the death age, the death
  // ages first come inside limits that count no one-time event.
  const ageInBalanceDateYearByPerson = eachPartner((partner) =>
    deathAgeToDieIn(people[partner].born, balanceDate.year),
  );
  const withLeversAndAssumptionsInside = {
    ...scenario,
    levers: leversCheck(profile, scenario.levers, leverLimits(profile))
      .insideLimits,
    assumptions: assumptionsCheck(
      scenario.assumptions,
      assumptionLimits(profile, ageInBalanceDateYearByPerson),
    ).insideLimits,
  };
  // Each one-time event's latest year comes from the death ages, once they're inside their limits.
  return {
    ...withLeversAndAssumptionsInside,
    oneTimeEvents: oneTimeEventsCheck(
      withLeversAndAssumptionsInside.oneTimeEvents,
      scenarioLimits(profile, withLeversAndAssumptionsInside).oneTimeEvents,
    ).insideLimits,
  };
}
