/** The part of this page's address after the "#", or null when there's nothing after it. */
export const planLinkInAddressBar = () => location.hash.slice(1) || null;

export function clearPlanLinkFromAddressBar(planLink: string) {
  // Another link may have been pasted over this one a moment ago.
  if (planLinkInAddressBar() === planLink)
    history.replaceState(null, "", location.pathname + location.search);
}
