import type { HouseholdProfile } from "@/engine";
import { newStoredPlan } from "@/storedPlan/newStoredPlan";
import {
  loadStoredPlan,
  memoryStorage,
  saveStoredPlan,
  type StoredPlanCopy,
  type StoredPlanStorage,
} from "@/storedPlan/storage";
import {
  applyStoredPlanAction,
  type StoredPlanAction,
} from "@/storedPlan/storedPlanAction";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";

/**
 * Holds a stored plan while the page is open, and saves each change to its storage. A change is given as an action, never
 * as a changed stored plan, since a screen's own stored plan could be out of date.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/324): shortcut: reads storage only as the page opens, so a save overwrites what another tab saved since; follow each change another tab makes.
export class StoredPlanStore {
  private readonly storage: StoredPlanStorage;
  private latestStoredPlanCopy: StoredPlanCopy;
  private readonly subscribers = new Set<() => void>();

  constructor(storage: StoredPlanStorage) {
    this.storage = storage;
    this.latestStoredPlanCopy = loadStoredPlan(storage);
  }

  /** The same object until the stored plan changes, as React's `useSyncExternalStore` needs. */
  get storedPlanCopy(): StoredPlanCopy {
    return this.latestStoredPlanCopy;
  }

  /** Calls `onCopyChange` each time `storedPlanCopy` changes, until the returned function is called. */
  subscribe(onCopyChange: () => void): () => void {
    this.subscribers.add(onCopyChange);
    return () => {
      this.subscribers.delete(onCopyChange);
    };
  }

  /** Starts a new stored plan. Throws if there's one already, since starting would overwrite it. */
  startStoredPlan(householdProfile: HouseholdProfile) {
    if (this.latestStoredPlanCopy.status !== "none")
      throw new Error("Can't start: this browser already has a stored plan");
    this.setStoredPlan(newStoredPlan(householdProfile, crypto.randomUUID()));
  }

  /** Applies an action to the latest stored plan, as made now. Throws unless a stored plan is open. */
  changeStoredPlan(action: StoredPlanAction) {
    if (this.latestStoredPlanCopy.status !== "opened")
      throw new Error(`Can't apply a ${action.type}: no stored plan is open`);
    const { storedPlan } = this.latestStoredPlanCopy;
    const changedStoredPlan = applyStoredPlanAction(
      storedPlan,
      action,
      Date.now(),
    );
    // A refused action gives back the same stored plan.
    if (changedStoredPlan !== storedPlan) this.setStoredPlan(changedStoredPlan);
  }

  // TODO(https://github.com/gartholomew/retirement-planning/issues/330): shortcut: a failed save only throws, which no screen shows; tell the household.
  private setStoredPlan(storedPlan: StoredPlan) {
    // Saved first, so a failed save leaves `storedPlanCopy` as it was.
    saveStoredPlan(this.storage, storedPlan);
    this.latestStoredPlanCopy = { status: "opened", storedPlan };
    for (const onCopyChange of this.subscribers) onCopyChange();
  }
}

/** A store opened with this stored plan and held in memory, so its changes last only as long as the page. */
export function inMemoryStoreOf(storedPlan: StoredPlan): StoredPlanStore {
  const storage = memoryStorage();
  saveStoredPlan(storage, storedPlan);
  return new StoredPlanStore(storage);
}
