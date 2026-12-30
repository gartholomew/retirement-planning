import { z } from "@/engine";
import { SCHEMA_VERSION, upgrade } from "@/storedPlan/migrations";
import { storedPlanCheck } from "@/storedPlan/storedPlanCheck";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";

// Still "plan": a new key would lose the stored plan every browser already keeps.
export const STORAGE_KEY = "plan";

/** What opening a stored plan finds: no stored plan, or one that opened, is from a newer version, or was refused. */
export type StoredPlanCopy =
  | { status: "none" }
  | { status: "opened"; storedPlan: StoredPlan }
  | { status: "newer" }
  | { status: "refused" };

/** What a stored plan is loaded from, saved to and removed from, such as a browser's local storage. */
export type StoredPlanStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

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

/** Throws rather than write a stored plan the next load would refuse. */
export function saveStoredPlan(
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

/** Storage held in memory, for as long as the page is open. */
export function memoryStorage(): StoredPlanStorage {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
  };
}

/**
 * Opens a stored plan's data: upgrades it to the current schema version, then checks the whole stored plan. Data
 * without a valid schema version, or with a newer one than this planner's, is neither upgraded nor checked.
 */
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
