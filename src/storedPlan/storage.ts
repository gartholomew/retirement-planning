import { z, type HouseholdProfile } from "@/engine";
import { SCHEMA_VERSION, upgrade } from "@/storedPlan/migrations";
import { newStoredPlan } from "@/storedPlan/newStoredPlan";
import {
  applyStoredPlanAction,
  type StoredPlanAction,
} from "@/storedPlan/storedPlanAction";
import { storedPlanCheck } from "@/storedPlan/storedPlanCheck";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";

/** What a load finds: no stored plan, or one that opened, is from a newer version, or was refused. */
export type StoredPlanCopy =
  | { status: "none" }
  | { status: "opened"; storedPlan: StoredPlan }
  | { status: "newer" }
  | { status: "refused" };

/** Opens this browser's stored plan. A refused copy is left as it was. */
export function loadStoredPlan(
  storage: Pick<Storage, "getItem">,
): StoredPlanCopy {
  const text = storage.getItem(STORAGE_KEY);
  if (text === null) return { status: "none" };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { status: "refused" };
  }
  return openStoredPlan(data);
}

/** Starts a new stored plan from a household profile, and saves it before returning it. */
export function startStoredPlan(
  storage: Pick<Storage, "setItem">,
  householdProfile: HouseholdProfile,
  scenarioId: string,
): StoredPlan {
  const storedPlan = newStoredPlan(householdProfile, scenarioId);
  saveStoredPlan(storage, storedPlan);
  return storedPlan;
}

/**
 * Applies an action made at `changedAt`, in milliseconds since 1970, to the stored plan, and saves the result before
 * returning it.
 */
export function changeStoredPlan(
  storage: Pick<Storage, "setItem">,
  storedPlan: StoredPlan,
  action: StoredPlanAction,
  changedAt: number,
): StoredPlan {
  const changedStoredPlan = applyStoredPlanAction(
    storedPlan,
    action,
    changedAt,
  );
  saveStoredPlan(storage, changedStoredPlan);
  return changedStoredPlan;
}

/** Storage held in memory, for as long as the page is open. */
export function memoryStorage(): Pick<Storage, "getItem" | "setItem"> {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

/** The load boundary: the wrapper and version, then each upgrade in turn, then the current schema. */
export function openStoredPlan(
  data: unknown,
): Exclude<StoredPlanCopy, { status: "none" }> {
  const wrapper = z
    .looseObject({ schemaVersion: z.int().min(1) })
    .safeParse(data);
  if (!wrapper.success) return { status: "refused" };
  const { schemaVersion } = wrapper.data;
  if (schemaVersion > SCHEMA_VERSION) return { status: "newer" };
  const { storedPlan } = storedPlanCheck(upgrade(data, schemaVersion));
  return storedPlan ? { status: "opened", storedPlan } : { status: "refused" };
}

/** Throws rather than write a stored plan the next load would refuse. */
function saveStoredPlan(
  storage: Pick<Storage, "setItem">,
  storedPlan: StoredPlan,
) {
  const { refusals } = storedPlanCheck(storedPlan);
  if (refusals.length > 0)
    throw new Error(
      `The stored plan has refusals: ${JSON.stringify(refusals)}`,
    );
  storage.setItem(STORAGE_KEY, JSON.stringify(storedPlan));
}

// Still "plan": a new key would lose the stored plan every browser already keeps.
const STORAGE_KEY = "plan";
