import { useEffect, useEffectEvent, useState } from "react";
import { openPlanLink, type PlanLinkOpenResult } from "@/planLink";
import type { PassphraseKey, StoredPlan } from "@/storedPlan";
import { clearPlanLinkFromAddressBar } from "@/ui/planLinkOpening/planLinkInAddressBar";

/**
 * Opens a plan link, and opens it again with each passphrase submitted for it. A link that opens or is damaged is
 * cleared from the address bar, so a reload or a bookmark can't bring back an old plan. A link that still needs its
 * passphrase stays there, so a reload asks again. So does a link from a newer version of the planner, so "Reload" can
 * open it.
 */
export function useOpenPlanLink(
  planLink: string,
  storedPassphraseKey: PassphraseKey | null,
  onOpened?: (storedPlan: StoredPlan) => void,
) {
  // null until a passphrase is submitted.
  const [submission, setSubmission] = useState<PassphraseSubmission | null>(
    null,
  );
  const [latestOpening, setLatestOpening] = useState<{
    result: PlanLinkOpenResult;
    submission: PassphraseSubmission | null;
  } | null>(null);
  const handleResult = useEffectEvent((result: PlanLinkOpenResult) => {
    setLatestOpening({ result, submission });
    // Before the link is cleared, so a plan that can't be saved leaves its link in the address bar.
    if (result.status === "opened") onOpened?.(result.storedPlan);
    if (result.status === "opened" || result.status === "damaged")
      clearPlanLinkFromAddressBar(planLink);
  });
  useEffect(() => {
    let isResultOutdated = false;
    const open = async () => {
      const result = await openPlanLink(
        planLink,
        storedPassphraseKey,
        submission?.passphrase,
      );
      // Deriving a key takes long enough for the link to be dismissed first, or for another link to arrive.
      if (!isResultOutdated) handleResult(result);
    };
    void open();
    return () => {
      isResultOutdated = true;
    };
  }, [planLink, storedPassphraseKey, submission]);
  return {
    /** null until the link has been opened once, which takes a moment. */
    result: latestOpening?.result ?? null,
    /** Whether the link is being opened with the passphrase submitted last. */
    isOpeningWithPassphrase:
      submission !== null && latestOpening?.submission !== submission,
    openWithPassphrase: (passphrase: string) => {
      setSubmission({ passphrase });
    },
  };
}

/** An object, so submitting the same passphrase again opens the link again. */
interface PassphraseSubmission {
  passphrase: string;
}
