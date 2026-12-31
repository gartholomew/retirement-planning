import { useSyncExternalStore } from "react";
import type { StoredPlanStore } from "@/storedPlan";

/** The store's `isStorageFailing`. The component using this hook renders again each time `isStorageFailing` changes. */
export const useIsStorageFailing = (store: StoredPlanStore): boolean =>
  useSyncExternalStore(
    (onStoredPlanStateChange) => store.subscribe(onStoredPlanStateChange),
    () => store.isStorageFailing,
  );
