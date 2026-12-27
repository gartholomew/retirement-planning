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
  /**
   * When the latest change to the plan was made, in milliseconds since 1970. A plan taken from a plan link counts as last
   * changed when the link was made. A stored plan upgraded from version 9 has its first unshared change's time, or else
   * its last share's. null until the next change for a plan never shared before that upgrade, and for the example
   * household.
   */
  latestChangeAt: number | null;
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

/** A plan and when the plan link that carries it was made. */
export interface Share {
  /** Milliseconds since 1970. */
  at: number;
  plan: Plan;
}

/** The key derived from the plan passphrase, never the passphrase, both in base64url. */
export interface PassphraseKey {
  key: string;
  salt: string;
}

/** What unshared changes are counted against. */
interface LastShare extends Share {
  /**
   * When the first unshared change was made, in milliseconds since 1970. A change made after a plan link, but before that
   * link was shared, has the time of sharing. A change in a stored plan upgraded from version 6 has the last share's time.
   * The planner records null when there are no unshared changes. The stored plan check also accepts null with unshared
   * changes, and a time without any, so `sharingStatusOf` finds the unshared changes by comparing the plan with the plan
   * as last shared.
   */
  firstUnsharedChangeAt: number | null;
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
  latestChangeAt: z.int().nonnegative().nullable(),
  balancesLastUpdated: balancesLastUpdatedSchema,
  lastShare: z
    .strictObject({
      at: z.int().nonnegative(),
      plan: planSchema,
      firstUnsharedChangeAt: z.int().nonnegative().nullable(),
    })
    .nullable(),
  passphraseKey: z
    .strictObject({
      // 32 bytes in base64url, an AES-256 key. A 16-byte key would lock links with AES-128, which is weaker. A key of a
      // length AES doesn't take would throw when a link is made, or when a link with this salt is opened.
      key: z.base64url().length(43),
      // 16 bytes in base64url, the length of the salt in a plan link.
      salt: z.base64url().length(22),
    })
    .nullable(),
});
