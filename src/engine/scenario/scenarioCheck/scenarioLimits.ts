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

/** The lowest and highest value each lever, assumption and one-time event's year can take. null where one doesn't apply. */
export interface ScenarioLimits {
  levers: LeverLimits;
  assumptions: AssumptionLimits;
  oneTimeEvents: OneTimeEventLimits;
}

/** Some limits depend on the scenario itself: its death ages and one-time events. */
export function scenarioLimits(
  profile: HouseholdProfile,
  scenario: Scenario,
): ScenarioLimits {
  const deaths = deathsOf(profile, scenario);
  return {
    levers: leverLimits(profile),
    assumptions: assumptionLimits(
      profile,
      lowestDeathAgeByPerson(profile, scenario.oneTimeEvents, deaths),
    ),
    oneTimeEvents: oneTimeEventLimits(profile, deaths),
  };
}
