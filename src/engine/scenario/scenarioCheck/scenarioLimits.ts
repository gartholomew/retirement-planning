import type { HouseholdProfile } from "@/engine/householdProfile";
import { deathsOf } from "@/engine/scenario/deaths";
import type { Scenario } from "@/engine/scenario/scenario";
import {
  assumptionLimits,
  type AssumptionLimits,
} from "@/engine/scenario/scenarioCheck/assumptions";
import {
  leverLimits,
  type LeverLimits,
} from "@/engine/scenario/scenarioCheck/levers";
import {
  lowestDeathAgeByPerson,
  oneTimeEventLimits,
  type OneTimeEventLimits,
} from "@/engine/scenario/scenarioCheck/oneTimeEvents";

/** Some limits depend on the scenario itself: its death ages and one-time events. */
export function scenarioLimits(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
): ScenarioLimits {
  const deaths = deathsOf(householdProfile, scenario);
  return {
    levers: leverLimits(householdProfile),
    assumptions: assumptionLimits(
      householdProfile,
      lowestDeathAgeByPerson(householdProfile, scenario.oneTimeEvents, deaths),
    ),
    oneTimeEvents: oneTimeEventLimits(householdProfile, deaths),
  };
}

/** The lowest and highest value each lever, assumption and one-time event's year can take. null where one doesn't apply. */
export interface ScenarioLimits {
  levers: LeverLimits;
  assumptions: AssumptionLimits;
  oneTimeEvents: OneTimeEventLimits;
}
