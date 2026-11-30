import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import { scenarioSchema, type Scenario } from "@/engine/schema/scenario";
import { assumptionRefusals } from "@/engine/schema/scenarioCheck/assumptions";
import { leverRefusals } from "@/engine/schema/scenarioCheck/levers";
import { oneTimeEventRefusals } from "@/engine/schema/scenarioCheck/oneTimeEvents";
import type { Refusal } from "@/engine/schema/scenarioCheck/limits";
import { scenarioLimits } from "@/engine/schema/scenarioCheck/scenarioLimits";
import { z } from "@/engine/zod";

/** Every value the scenario schema, a scenario limit or another rule refuses. The engine only runs a scenario with none. */
export function scenarioRefusals(
  profile: HouseholdProfile,
  scenario: Scenario,
): Refusal[] {
  // The limits are worked out from the scenario, so they're checked only once it passes the scenario schema.
  const result = looseScenarioSchema.safeParse(scenario);
  if (!result.success)
    return result.error.issues.map(({ path, message }) => ({ path, message }));
  const limits = scenarioLimits(profile, scenario);
  return [
    ...leverRefusals(scenario.levers, limits),
    ...assumptionRefusals(scenario.assumptions, limits.assumptions),
    ...oneTimeEventRefusals(scenario.oneTimeEvents, limits),
  ];
}

// Lets other top-level keys through, since the stored plan checks a saved scenario's id and name.
const looseScenarioSchema = z.looseObject(scenarioSchema.shape);
