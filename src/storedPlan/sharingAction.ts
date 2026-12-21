import type { PassphraseKey, StoredPlan } from "@/storedPlan/storedPlanSchema";

export interface SharingAction {
  type: "passphraseSet";
  passphraseKey: PassphraseKey;
}

export function applySharingAction(
  storedPlan: StoredPlan,
  { passphraseKey }: SharingAction,
): StoredPlan {
  return { ...storedPlan, passphraseKey };
}
