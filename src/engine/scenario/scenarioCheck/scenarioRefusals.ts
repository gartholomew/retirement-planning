import type { HouseholdProfile } from "@/engine/householdProfile";
import type { Refusal } from "@/engine/refusal";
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
  profile: HouseholdProfile,
  scenario: Scenario,
): Refusal<ScenarioRefusalReason>[] {
  // The limits are worked out from the scenario, so they're checked only once it passes the scenario schema.
  const result = looseScenarioSchema.safeParse(scenario);
  if (!result.success)
    return result.error.issues.map((issue) => ({
      path: issue.path,
      reason: schemaRefusalReason(issue),
    }));
  const limits = scenarioLimits(profile, scenario);
  return [
    ...leversCheck(profile, scenario.levers, limits.levers).refusals,
    ...assumptionsCheck(scenario.assumptions, limits.assumptions).refusals,
    ...oneTimeEventsCheck(scenario.oneTimeEvents, limits.oneTimeEvents)
      .refusals,
    ...idAndAmountRefusals(scenario.oneTimeEvents),
  ];
}

/** The reason for one of the scenario schema's refusals, from the rule Zod reports it broke. */
function schemaRefusalReason(issue: z.core.$ZodIssue): ScenarioRefusalReason {
  // Zod reports a number that isn't whole as an int expected, and anything else that isn't a finite number as a number expected.
  if (issue.code === "invalid_type" && issue.expected === "int")
    return { kind: "notWhole" };
  if (issue.code === "invalid_type" && issue.expected === "number")
    return { kind: "notANumber" };
  // The scenario schema's minimums on numbers are 0: positive() leaves it out, and nonnegative() takes it.
  if (
    issue.code === "too_small" &&
    (issue.origin === "number" || issue.origin === "int")
  )
    return issue.inclusive
      ? { kind: "belowMinimum", minimum: Number(issue.minimum) }
      : { kind: "notAboveZero" };
  return { kind: "malformed" };
}

// Lets other top-level keys through, since the stored plan checks a saved scenario's id and name.
const looseScenarioSchema = z.looseObject(scenarioSchema.shape);
