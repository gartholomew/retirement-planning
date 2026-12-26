import { householdProfileSchema, z } from "@/engine";
import { markBalancesUpdatedAtBalanceDate } from "@/storedPlan/balancesLastUpdated";
import { SCHEMA_VERSION, upgrade } from "@/storedPlan/migrations";
import { openStoredPlan, type StoredPlanCopy } from "@/storedPlan/storage";
import type { PassphraseKey } from "@/storedPlan/storedPlanSchema";

/**
 * Opens the plan a plan link carries as the stored plan a browser keeps once it takes that plan, through the same
 * upgrades and load boundary as a stored plan loaded from storage. The plan counts as shared when the link was made, and
 * the stored plan keeps the passphrase key that opened the link.
 */
export function openStoredPlanFromLink(
  { schemaVersion, sharedAt, plan }: PlanLinkContents,
  passphraseKey: PassphraseKey,
): Exclude<StoredPlanCopy, { status: "none" }> {
  if (schemaVersion > SCHEMA_VERSION) return { status: "newer" };
  // The last share is built before the upgrades, so they upgrade both the plan and the plan as last shared. The stored
  // plan they upgrade has no latest change, balances last updated, first unshared change or passphrase key yet.
  const upgraded = upgradedStoredPlan.safeParse(
    upgrade(
      { schemaVersion, plan, lastShare: { at: sharedAt, plan } },
      schemaVersion,
    ),
  );
  if (!upgraded.success) return { status: "refused" };
  return openStoredPlan({
    ...upgraded.data,
    // A link carries no time for its plan's latest change, which was made before the link.
    latestChangeAt: sharedAt,
    // A link carries no balances last updated, so every balance counts as updated in the month of the link's balance
    // date.
    balancesLastUpdated: markBalancesUpdatedAtBalanceDate(
      upgraded.data.plan.householdProfile,
    ),
    // The plan is exactly the plan as last shared.
    lastShare: { ...upgraded.data.lastShare, firstUnsharedChangeAt: null },
    passphraseKey,
  });
}

/** What a plan link carries, once it's decrypted and decompressed. */
export interface PlanLinkContents {
  /** A whole number from 1. */
  schemaVersion: number;
  /** When the link was made, in milliseconds since 1970. */
  sharedAt: number;
  /** The plan, in the shape of its schema version. */
  plan: unknown;
}

// Only the household profile and the last share are read before the load boundary checks the whole stored plan.
const upgradedStoredPlan = z.looseObject({
  plan: z.looseObject({ householdProfile: householdProfileSchema }),
  lastShare: z.looseObject({}),
});
