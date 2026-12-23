import type {
  PassphraseKey,
  Share,
  StoredPlan,
} from "@/storedPlan/storedPlanSchema";

export type SharingAction =
  | { type: "passphraseSet"; passphraseKey: PassphraseKey }
  // Holds what the link carries, since the stored plan's plan can change once the link is made.
  | { type: "planShared"; share: Share };

/** The stored plan after a sharing action. */
export function applySharingAction(
  storedPlan: StoredPlan,
  action: SharingAction,
): StoredPlan {
  switch (action.type) {
    case "passphraseSet":
      // Another tab may have set a passphrase first, and links already sent are locked with that one.
      if (storedPlan.passphraseKey) return storedPlan;
      return { ...storedPlan, passphraseKey: action.passphraseKey };
    case "planShared":
      return {
        ...storedPlan,
        lastShare: action.share,
        // The link carried every change so far, except one made since the link was. `applyStoredPlanAction` gives that
        // change the time of this action.
        firstUnsharedChangeAt: null,
      };
  }
}
