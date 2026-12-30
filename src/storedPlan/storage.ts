import { z } from "@/engine";
import { SCHEMA_VERSION, upgrade } from "@/storedPlan/migrations";
import { storedPlanCheck } from "@/storedPlan/storedPlanCheck";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";

// Still "plan": a new key would lose the stored plan every browser already keeps.
export const STORAGE_KEY = "plan";

/**
 * Whether a stored plan was found, what opening it found, and whether the latest one is saved. A stored plan the
 * planner starts, changes or takes from a plan link counts as opened.
 */
export type StoredPlanState =
  // isStorageBlocked is true when the browser doesn't let the page read its storage, which may hold a stored plan.
  | { status: "none"; isStorageBlocked: boolean }
  // isSaved is false once a save of the stored plan fails, until a later save succeeds.
  | { status: "opened"; storedPlan: StoredPlan; isSaved: boolean }
  | Exclude<StoredPlanOpenResult, { status: "opened" }>;

/** What opening a stored plan finds. */
export type StoredPlanOpenResult =
  | { status: "opened"; storedPlan: StoredPlan }
  // From a newer version of the planner.
  | { status: "newer" }
  | { status: "refused" };

/** What a stored plan is loaded from, saved to and removed from, such as a browser's local storage. */
export type StoredPlanStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

/** Opens this browser's stored plan. A refused stored plan is left as it was. */
export function loadStoredPlan(
  storage: Pick<Storage, "getItem">,
): StoredPlanState {
  let text: string | null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    return { status: "none", isStorageBlocked: true };
  }
  if (text === null) return { status: "none", isStorageBlocked: false };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { status: "refused" };
  }
  const openResult = openStoredPlan(data);
  return openResult.status === "opened"
    ? { ...openResult, isSaved: true }
    : openResult;
}

/**
 * Saves a stored plan, and returns it opened, with whether the storage took it. A browser's storage refuses a save when
 * it's full or blocked. Throws rather than write a stored plan the next load would refuse.
 */
export function saveStoredPlan(
  storage: Pick<Storage, "setItem">,
  storedPlan: StoredPlan,
): StoredPlanState {
  const { refusals } = storedPlanCheck(storedPlan);
  if (refusals.length > 0)
    throw new Error(
      `The stored plan has refusals: ${JSON.stringify(refusals)}`,
    );
  const text = JSON.stringify(storedPlan);
  try {
    storage.setItem(STORAGE_KEY, text);
  } catch {
    return { status: "opened", storedPlan, isSaved: false };
  }
  return { status: "opened", storedPlan, isSaved: true };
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

/** Stands in for a browser's local storage while the browser blocks it. Every read, save and removal throws. */
export const blockedStorage: StoredPlanStorage = {
  getItem: refuseAccess,
  setItem: refuseAccess,
  removeItem: refuseAccess,
};

/**
 * Opens a stored plan's data: upgrades it to the current schema version, then checks the whole stored plan. Data
 * without a valid schema version, or with a newer one than this planner's, is neither upgraded nor checked.
 */
export function openStoredPlan(data: unknown): StoredPlanOpenResult {
  const wrapper = z
    .looseObject({ schemaVersion: z.int().min(1) })
    .safeParse(data);
  if (!wrapper.success) return { status: "refused" };
  const { schemaVersion } = wrapper.data;
  if (schemaVersion > SCHEMA_VERSION) return { status: "newer" };
  const { storedPlan } = storedPlanCheck(upgrade(data, schemaVersion));
  return storedPlan ? { status: "opened", storedPlan } : { status: "refused" };
}

function refuseAccess(): never {
  throw new DOMException("Storage is blocked", "SecurityError");
}
