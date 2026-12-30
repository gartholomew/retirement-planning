import { useSyncExternalStore } from "react";
import type { StoredPlanState, StoredPlanStore } from "@/storedPlan";

/** The store's `storedPlanState`. The component using this hook renders again each time the store changes it. */
export const useStoredPlanState = (store: StoredPlanStore): StoredPlanState =>
  useSyncExternalStore(
    (onStoredPlanStateChange) => store.subscribe(onStoredPlanStateChange),
    () => store.storedPlanState,
  );
