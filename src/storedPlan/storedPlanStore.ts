import type { HouseholdProfile } from "@/engine";
import { newStoredPlan } from "@/storedPlan/newStoredPlan";
import {
  loadStoredPlan,
  memoryStorage,
  saveStoredPlan,
  STORAGE_KEY,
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
export class StoredPlanStore {
  private readonly storage: StoredPlanStorage;
  private latestStoredPlanCopy: StoredPlanCopy;
  private readonly subscribers = new Set<() => void>();

  constructor(storage: StoredPlanStorage) {
    this.storage = storage;
    // PROTOTYPE: blocked storage throws when it's read.
    try {
      this.latestStoredPlanCopy = loadStoredPlan(storage);
    } catch {
      this.latestStoredPlanCopy = { status: "none", storageBlocked: true };
    }
  }

  /** Opens a store of this browser's stored plan, which follows each change another tab makes to it. */
  static openFromBrowser(): StoredPlanStore {
    const store = new StoredPlanStore(localStorage);
    // The browser sends this event only to the tabs that didn't make the change.
    window.addEventListener("storage", ({ key }) => {
      // The key is null when another tab clears local storage. Any other key is something else's, such as the colour
      // scheme's.
      if (key === STORAGE_KEY || key === null) store.reloadStoredPlan();
    });
    return store;
  }

  /** The same object until the stored plan is changed or reloaded, as React's `useSyncExternalStore` needs. */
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

  private reloadStoredPlan() {
    this.setStoredPlanCopy(loadStoredPlan(this.storage));
  }

  // TODO(https://github.com/gartholomew/retirement-planning/issues/330): shortcut: a failed save only throws, which no screen shows; tell the household.
  private setStoredPlan(storedPlan: StoredPlan) {
    // PROTOTYPE: a change the browser refuses to save stays on screen, marked as not saved.
    let isSaved = true;
    try {
      saveStoredPlan(this.storage, storedPlan);
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
      isSaved = false;
    }
    this.setStoredPlanCopy({ status: "opened", storedPlan, isSaved });
  }

  private setStoredPlanCopy(storedPlanCopy: StoredPlanCopy) {
    this.latestStoredPlanCopy = storedPlanCopy;
    for (const onCopyChange of this.subscribers) onCopyChange();
  }
}

/** A store opened with this stored plan and held in memory, so its changes last only as long as the page. */
export function inMemoryStoreOf(storedPlan: StoredPlan): StoredPlanStore {
  const storage = memoryStorage();
  saveStoredPlan(storage, storedPlan);
  return new StoredPlanStore(storage);
}
