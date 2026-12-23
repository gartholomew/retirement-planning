import { useSyncExternalStore } from "react";
import type { StoredPlanCopy, StoredPlanStore } from "@/storedPlan";

/** The store's `storedPlanCopy`. The component using this hook renders again each time the store changes it. */
export const useStoredPlanCopy = (store: StoredPlanStore): StoredPlanCopy =>
  useSyncExternalStore(
    (onCopyChange) => store.subscribe(onCopyChange),
    () => store.storedPlanCopy,
  );
