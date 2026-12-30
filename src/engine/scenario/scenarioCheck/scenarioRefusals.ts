import type { HouseholdProfile } from "@/engine/householdProfile";
import { schemaRefusals, type Refusal } from "@/engine/refusal";
import { scenarioSchema, type Scenario } from "@/engine/scenario/scenario";
import { assumptionsCheck } from "@/engine/scenario/scenarioCheck/assumptions";
import { leversCheck } from "@/engine/scenario/scenarioCheck/levers";
import {
  idAndAmountRefusals,
  oneTimeEventsCheck,
} from "@/engine/scenario/scenarioCheck/oneTimeEvents";
import type { ScenarioRefusalReason } from "@/engine/scenario/scenarioCheck/scenarioRefusalReason";
import { scenarioLimits } from "@/engine/scenario/scenarioCheck/scenarioLimits";
import { z } from "@/engine/zod";

/** Every value the scenario schema, a scenario limit or another rule refuses. The engine only runs a scenario with none. */
export function scenarioRefusals(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
): Refusal<ScenarioRefusalReason>[] {
  // The limits are worked out from the scenario, so they're checked only once it passes the scenario schema.
  const result = looseScenarioSchema.safeParse(scenario);
  if (!result.success) return schemaRefusals(result.error.issues);
  const limits = scenarioLimits(householdProfile, scenario);
  return [
    ...leversCheck(householdProfile, scenario.levers, limits.levers).refusals,
    ...assumptionsCheck(scenario.assumptions, limits.assumptions).refusals,
    ...oneTimeEventsCheck(scenario.oneTimeEvents, limits.oneTimeEvents)
      .refusals,
    ...idAndAmountRefusals(scenario.oneTimeEvents),
  ];
}

// Lets other top-level keys through, since the stored plan checks a saved scenario's id and name.
const looseScenarioSchema = z.looseObject(scenarioSchema.shape);
