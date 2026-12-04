import {
  householdProfileSchema,
  scenarioRefusals,
  scenarioSchema,
  z,
  type HouseholdProfile,
  type Refusal,
  type Scenario,
} from "@/engine";
import {
  balancesLastUpdatedRefusals,
  balancesLastUpdatedSchema,
  type BalancesLastUpdated,
} from "@/plan/balancesLastUpdated";
import { SCHEMA_VERSION } from "@/plan/migrations";

/** Everything this browser keeps for the household, as it's stored. */
export interface StoredPlan {
  schemaVersion: typeof SCHEMA_VERSION;
  plan: Plan;
  balancesLastUpdated: BalancesLastUpdated;
  /** null until the plan is first shared. */
  lastShare: LastShare | null;
  /** null until the plan passphrase is set. */
  passphraseKey: PassphraseKey | null;
}

/** A household profile and its saved scenarios, in tab order. */
export interface Plan {
  householdProfile: HouseholdProfile;
  scenarios: SavedScenario[];
}

export interface SavedScenario extends Scenario {
  /** Kept through renames, so changes can be counted against the plan as last shared. */
  id: string;
  name: string;
}

export interface LastShare {
  /** Milliseconds since 1970. */
  at: number;
  /** The plan as it was shared, which changes since are counted against. */
  plan: Plan;
}

/** The key derived from the plan passphrase, never the passphrase, both in base64url. */
export interface PassphraseKey {
  key: string;
  salt: string;
}

const savedScenarioSchema = scenarioSchema.extend({
  id: z.string().min(1),
  name: z.string().regex(/\S/),
});

const planSchema = z
  .strictObject({
    householdProfile: householdProfileSchema,
    scenarios: z.array(savedScenarioSchema).min(1),
  })
  .superRefine(({ householdProfile, scenarios }, ctx) => {
    scenarios.forEach((scenario, i) => {
      if (scenarios.findIndex(({ id }) => id === scenario.id) !== i)
        ctx.addIssue({
          code: "custom",
          path: ["scenarios", i, "id"],
          message: "Already used",
        });
      for (const refusal of scenarioRefusals(householdProfile, scenario))
        ctx.addIssue(refusalIssue(refusal, ["scenarios", i]));
    });
  });

export const storedPlanSchema = z
  .strictObject({
    schemaVersion: z.literal(SCHEMA_VERSION),
    plan: planSchema,
    balancesLastUpdated: balancesLastUpdatedSchema,
    lastShare: z
      .strictObject({ at: z.int().nonnegative(), plan: planSchema })
      .nullable(),
    passphraseKey: z
      .strictObject({ key: z.base64url(), salt: z.base64url() })
      .nullable(),
  })
  .superRefine(({ plan, balancesLastUpdated }, ctx) => {
    for (const refusal of balancesLastUpdatedRefusals(
      plan.householdProfile,
      balancesLastUpdated,
    ))
      ctx.addIssue(refusalIssue(refusal, []));
  });

/**
 * A refusal as a Zod issue, with its path under `pathAbove`. No screen words a stored plan's refusals, so the issue's
 * message holds the reason as JSON, for the console.
 */
function refusalIssue(
  { path, reason }: Refusal<unknown>,
  pathAbove: PropertyKey[],
) {
  return {
    code: "custom" as const,
    path: [...pathAbove, ...path],
    message: JSON.stringify(reason),
  };
}
