import { deathsOf } from "@/engine/schema/deaths";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import type { Scenario } from "@/engine/schema/scenario";
import {
  assumptionLimits,
  type AssumptionLimits,
} from "@/engine/schema/scenarioCheck/assumptions";
import {
  leverLimits,
  type LeverLimits,
} from "@/engine/schema/scenarioCheck/levers";
import {
  oneTimeEventLimits,
  type OneTimeEventLimits,
} from "@/engine/schema/scenarioCheck/oneTimeEvents";

/** The lowest and highest value each lever, assumption and one-time event's year can take. null where one doesn't apply. */
export type ScenarioLimits = LeverLimits & {
  assumptions: AssumptionLimits;
} & OneTimeEventLimits;

/** Some limits depend on the scenario itself: its death ages and one-time events. */
export function scenarioLimits(
  profile: HouseholdProfile,
  scenario: Scenario,
): ScenarioLimits {
  const deaths = deathsOf(profile, scenario);
  return {
    ...leverLimits(profile),
    assumptions: assumptionLimits(profile, scenario.oneTimeEvents, deaths),
    ...oneTimeEventLimits(profile, deaths),
  };
}
