import { ageReachedIn } from "@/engine/dates";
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
  householdProfile: HouseholdProfile,
  scenario: S,
): { scenario: S; knockOnChanges: KnockOnChange[] } {
  const insideLimits = plainScenarioInsideLimits(householdProfile, scenario);
  return {
    scenario: { ...scenario, ...insideLimits },
    knockOnChanges: knockOnChangesBetween(scenario, insideLimits),
  };
}

// Takes a plain scenario, not a saved one: spreading a generic type skips the check on each value written.
function plainScenarioInsideLimits(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
): Scenario {
  const { people, balanceDate } = householdProfile;
  // So that a one-time event past a new death year has its year changed rather than raising the death age, the death
  // ages first come inside limits that count no one-time event.
  const ageInBalanceDateYearByPerson = eachPartner((partnerKey) =>
    ageReachedIn(people[partnerKey].born, balanceDate.year),
  );
  const withLeversAndAssumptionsInside = {
    ...scenario,
    levers: leversCheck(
      householdProfile,
      scenario.levers,
      leverLimits(householdProfile),
    ).insideLimits,
    assumptions: assumptionsCheck(
      scenario.assumptions,
      assumptionLimits(householdProfile, ageInBalanceDateYearByPerson),
    ).insideLimits,
  };
  // Each one-time event's latest year comes from the death ages, once they're inside their limits.
  return {
    ...withLeversAndAssumptionsInside,
    oneTimeEvents: oneTimeEventsCheck(
      withLeversAndAssumptionsInside.oneTimeEvents,
      scenarioLimits(householdProfile, withLeversAndAssumptionsInside)
        .oneTimeEvents,
    ).insideLimits,
  };
}
