import { useEffect, useState } from "react";
import { planLinkInAddressBar } from "@/ui/planLinkOpening/planLinkInAddressBar";

/**
 * The plan link this page was loaded with, or one pasted into its address bar since. The hook keeps the link after it's
 * cleared from the address bar, until it's dismissed.
 */
export function useArrivedPlanLink() {
  const [arrival, setArrival] = useState(() => ({
    planLink: planLinkInAddressBar(),
    arrivalCount: 0,
  }));
  useEffect(() => {
    // A link pasted into an open tab changes only the part after the "#", which doesn't load the page again.
    const readAddressBar = () => {
      setArrival((previous) => ({
        planLink: planLinkInAddressBar(),
        arrivalCount: previous.arrivalCount + 1,
      }));
    };
    window.addEventListener("hashchange", readAddressBar);
    return () => {
      window.removeEventListener("hashchange", readAddressBar);
    };
  }, []);
  return {
    /** The part after the "#". null when there's no plan link, or once it's dismissed. */
    planLink: arrival.planLink,
    /** Different each time a link arrives, even the same link again. As a `key`, it makes each arrival start afresh. */
    arrivalCount: arrival.arrivalCount,
    dismissPlanLink: () => {
      setArrival({ ...arrival, planLink: null });
    },
  };
}
