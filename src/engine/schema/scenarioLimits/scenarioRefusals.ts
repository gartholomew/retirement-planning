import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import { scenarioSchema, type Scenario } from "@/engine/schema/scenario";
import { assumptionRefusals } from "@/engine/schema/scenarioLimits/assumptions";
import { leverRefusals } from "@/engine/schema/scenarioLimits/levers";
import { oneTimeEventRefusals } from "@/engine/schema/scenarioLimits/oneTimeEvents";
import type { Refusal } from "@/engine/schema/scenarioLimits/ranges";
import { scenarioLimits } from "@/engine/schema/scenarioLimits/scenarioLimits";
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
    ...leverRefusals(scenario, limits),
    ...assumptionRefusals(scenario.assumptions, limits.assumptions),
    ...oneTimeEventRefusals(scenario, limits),
  ];
}

// Lets other top-level keys through, since the stored plan checks a saved scenario's id and name.
const looseScenarioSchema = z.looseObject(scenarioSchema.shape);
