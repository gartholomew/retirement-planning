import type {
  LastShare,
  PassphraseKey,
  StoredPlan,
} from "@/storedPlan/storedPlanSchema";

export type SharingAction =
  | { type: "passphraseSet"; passphraseKey: PassphraseKey }
  // Holds the plan the link carries, since the stored plan's can change while the link is being sent.
  | { type: "planShared"; lastShare: LastShare };

export function applySharingAction(
  storedPlan: StoredPlan,
  action: SharingAction,
): StoredPlan {
  switch (action.type) {
    case "passphraseSet":
      return { ...storedPlan, passphraseKey: action.passphraseKey };
    case "planShared":
      return {
        ...storedPlan,
        lastShare: action.lastShare,
        // The link carried every change so far, except one made while the link was being sent. That change gets the
        // share's time from `applyStoredPlanAction`.
        firstUnsharedChangeAt: null,
      };
  }
}
