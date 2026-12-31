import type { HouseholdProfile } from "@/engine";
import { newStoredPlan } from "@/storedPlan/newStoredPlan";
import {
  blockedStorage,
  loadStoredPlan,
  memoryStorage,
  saveStoredPlan,
  STORAGE_KEY,
  type StoredPlanState,
  type StoredPlanStorage,
} from "@/storedPlan/storage";
import {
  applyStoredPlanAction,
  type StoredPlanAction,
} from "@/storedPlan/storedPlanAction";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";

/**
 * Holds a stored plan while the page is open, and saves each change to its storage. When a save fails, the store still
 * holds the change, and the next change tries to save the whole stored plan again. A change is given as an action, never
 * as a changed stored plan, since a screen's own stored plan could be out of date.
 */
export class StoredPlanStore {
  private readonly storage: StoredPlanStorage;
  private latestStoredPlanState: StoredPlanState = { status: "none" };
  private didLatestStorageUseFail = false;
  private readonly subscribers = new Set<() => void>();

  constructor(storage: StoredPlanStorage) {
    this.storage = storage;
    this.loadFromStorage();
  }

  /**
   * Opens a store of this browser's stored plan, which follows each change another tab makes to it. When the browser
   * blocks storage as the page opens, the store saves nothing until the page is reloaded, even if the browser stops
   * blocking storage. Saving could overwrite a stored plan that the store couldn't read.
   */
  static openFromBrowser(): StoredPlanStore {
    let storage: StoredPlanStorage;
    try {
      storage = localStorage;
      // A browser may block storage only once it's read.
      storage.getItem(STORAGE_KEY);
    } catch {
      return new StoredPlanStore(blockedStorage);
    }
    const store = new StoredPlanStore(storage);
    // The browser sends this event only to the tabs that didn't make the change.
    window.addEventListener("storage", ({ key }) => {
      // The key is null when another tab clears local storage. Any other key is something else's, such as the colour
      // scheme's.
      if (key === STORAGE_KEY || key === null) store.loadFromStorage();
    });
    return store;
  }

  /** The same object until the stored plan is changed or reloaded, as React's `useSyncExternalStore` needs. */
  get storedPlanState(): StoredPlanState {
    return this.latestStoredPlanState;
  }

  /** Whether the last read or save of the stored plan failed, as each does when a browser blocks its storage. */
  get isStorageFailing(): boolean {
    return this.didLatestStorageUseFail;
  }

  /**
   * Calls `onStoredPlanStateChange` each time `storedPlanState` changes, until the returned function is called.
   * `isStorageFailing` changes only when `storedPlanState` does, and is set before the call.
   */
  subscribe(onStoredPlanStateChange: () => void): () => void {
    this.subscribers.add(onStoredPlanStateChange);
    return () => {
      this.subscribers.delete(onStoredPlanStateChange);
    };
  }

  /** Starts a new stored plan. Throws if there's one already, since starting would overwrite it. */
  startStoredPlan(householdProfile: HouseholdProfile) {
    if (this.latestStoredPlanState.status !== "none")
      throw new Error("Can't start: this browser already has a stored plan");
    this.setStoredPlan(
      newStoredPlan(householdProfile, crypto.randomUUID(), Date.now()),
    );
  }

  /**
   * Keeps the stored plan opened from a plan link, in place of any stored plan here. Throws if the one here is from a
   * newer version of the planner, which reloading the page would open.
   */
  takeStoredPlanFromLink(storedPlan: StoredPlan) {
    if (this.latestStoredPlanState.status === "newer")
      throw new Error(
        "Can't take a link's plan: this browser's stored plan is from a newer version",
      );
    this.setStoredPlan(storedPlan);
  }

  /** Applies an action to the latest stored plan, as made now. Throws unless a stored plan is open. */
  changeStoredPlan(action: StoredPlanAction) {
    if (this.latestStoredPlanState.status !== "opened")
      throw new Error(`Can't apply a ${action.type}: no stored plan is open`);
    const { storedPlan } = this.latestStoredPlanState;
    const changedStoredPlan = applyStoredPlanAction(
      storedPlan,
      action,
      Date.now(),
    );
    // A refused action gives back the same stored plan.
    if (changedStoredPlan !== storedPlan) this.setStoredPlan(changedStoredPlan);
  }

  /** Removes the stored plan, with the key made from the plan passphrase. Throws unless a stored plan is open. */
  removeStoredPlan() {
    if (this.latestStoredPlanState.status !== "opened")
      throw new Error("Can't remove the stored plan: no stored plan is open");
    try {
      this.storage.removeItem(STORAGE_KEY);
    } catch {
      // Blocked storage refuses the removal. Loading from it then leaves no stored plan open, and marks storage as
      // failing.
    }
    this.loadFromStorage();
  }

  private loadFromStorage() {
    const { storedPlanState, isStorageReadable } = loadStoredPlan(this.storage);
    this.didLatestStorageUseFail = !isStorageReadable;
    this.setStoredPlanState(storedPlanState);
  }

  private setStoredPlan(storedPlan: StoredPlan) {
    const { isSaved } = saveStoredPlan(this.storage, storedPlan);
    this.didLatestStorageUseFail = !isSaved;
    this.setStoredPlanState({ status: "opened", storedPlan });
  }

  private setStoredPlanState(storedPlanState: StoredPlanState) {
    this.latestStoredPlanState = storedPlanState;
    for (const onStoredPlanStateChange of this.subscribers)
      onStoredPlanStateChange();
  }
}

/** A store opened with this stored plan and held in memory, so its changes last only as long as the page. */
export function inMemoryStoreOf(storedPlan: StoredPlan): StoredPlanStore {
  const storage = memoryStorage();
  saveStoredPlan(storage, storedPlan);
  return new StoredPlanStore(storage);
}
