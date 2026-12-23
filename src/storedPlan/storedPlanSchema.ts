import {
  householdProfileSchema,
  scenarioSchema,
  z,
  type HouseholdProfile,
  type Scenario,
} from "@/engine";
import {
  balancesLastUpdatedSchema,
  type BalancesLastUpdated,
} from "@/storedPlan/balancesLastUpdated";
import { SCHEMA_VERSION } from "@/storedPlan/migrations";

/** Everything this browser keeps for the household, as it's stored. */
export interface StoredPlan {
  schemaVersion: typeof SCHEMA_VERSION;
  plan: Plan;
  balancesLastUpdated: BalancesLastUpdated;
  /** null until the plan is first shared. */
  lastShare: LastShare | null;
  /**
   * When the first unshared change was made, in milliseconds since 1970, or the last share's time when the change's own
   * isn't known. The planner records null when there are no unshared changes. The stored plan check also accepts null
   * with unshared changes, and a time without any, so `sharingStatusOf` finds the unshared changes by comparing the plan
   * with the plan as last shared.
   */
  firstUnsharedChangeAt: number | null;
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

/** The key derived from the plan passphrase, never the passphrase, both in base64url. */
export interface PassphraseKey {
  key: string;
  salt: string;
}

const savedScenarioSchema = scenarioSchema.extend({
  id: z.string().min(1),
  name: z.string().regex(/\S/),
});

const planSchema = z.strictObject({
  householdProfile: householdProfileSchema,
  scenarios: z.array(savedScenarioSchema).min(1),
});

export const storedPlanSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  plan: planSchema,
  balancesLastUpdated: balancesLastUpdatedSchema,
  lastShare: z
    .strictObject({ at: z.int().nonnegative(), plan: planSchema })
    .nullable(),
  firstUnsharedChangeAt: z.int().nonnegative().nullable(),
  passphraseKey: z
    .strictObject({ key: z.base64url(), salt: z.base64url() })
    .nullable(),
});

interface LastShare {
  /** Milliseconds since 1970. */
  at: number;
  /** The plan as it was shared, which changes since are counted against. */
  plan: Plan;
}
