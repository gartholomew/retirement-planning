import type {
  PassphraseKey,
  Plan,
  StoredPlan,
} from "@/storedPlan/storedPlanSchema";

export type SharingAction =
  | { type: "passphraseSet"; passphraseKey: PassphraseKey }
  // Holds the plan the link carries, since the stored plan's can change while the link is being sent.
  | { type: "planShared"; sharedPlan: Plan };

/** The stored plan after a sharing action made at `changedAt`, in milliseconds since 1970. */
export function applySharingAction(
  storedPlan: StoredPlan,
  action: SharingAction,
  changedAt: number,
): StoredPlan {
  switch (action.type) {
    case "passphraseSet":
      return { ...storedPlan, passphraseKey: action.passphraseKey };
    case "planShared":
      return {
        ...storedPlan,
        lastShare: { at: changedAt, plan: action.sharedPlan },
        // The link carried every change so far, except one made while the link was being sent. That change gets the
        // share's time from `applyStoredPlanAction`.
        firstUnsharedChangeAt: null,
      };
  }
}
