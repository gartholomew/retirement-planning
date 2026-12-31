import { z } from "@/engine";
import { SCHEMA_VERSION, upgrade } from "@/storedPlan/migrations";
import { storedPlanCheck } from "@/storedPlan/storedPlanCheck";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";

// Still "plan": a new key would lose the stored plan every browser already keeps.
export const STORAGE_KEY = "plan";

/**
 * Whether a stored plan was found, and what opening it found. A stored plan the planner starts, changes or takes from a
 * plan link counts as opened.
 */
export type StoredPlanState = { status: "none" } | StoredPlanOpenResult;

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

/**
 * Opens this browser's stored plan, and returns whether its storage could be read. Storage that the browser blocks can't
 * be read, but may still hold a stored plan. A refused stored plan is left as it was.
 */
export function loadStoredPlan(storage: Pick<Storage, "getItem">): {
  storedPlanState: StoredPlanState;
  isStorageReadable: boolean;
} {
  let text: string | null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    return { storedPlanState: { status: "none" }, isStorageReadable: false };
  }
  return { storedPlanState: openStoredPlanText(text), isStorageReadable: true };
}

/**
 * Saves a stored plan, and returns whether the storage took it. A browser's storage refuses a save when it's full or
 * blocked. Throws rather than write a stored plan the next load would refuse.
 */
export function saveStoredPlan(
  storage: Pick<Storage, "setItem">,
  storedPlan: StoredPlan,
): { isSaved: boolean } {
  const { refusals } = storedPlanCheck(storedPlan);
  if (refusals.length > 0)
    throw new Error(
      `The stored plan has refusals: ${JSON.stringify(refusals)}`,
    );
  const text = JSON.stringify(storedPlan);
  try {
    storage.setItem(STORAGE_KEY, text);
  } catch {
    return { isSaved: false };
  }
  return { isSaved: true };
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

/** Opens the stored plan that storage holds as this text. The text is null when storage holds no stored plan. */
function openStoredPlanText(text: string | null): StoredPlanState {
  if (text === null) return { status: "none" };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { status: "refused" };
  }
  return openStoredPlan(data);
}

function refuseAccess(): never {
  throw new DOMException("Storage is blocked", "SecurityError");
}
