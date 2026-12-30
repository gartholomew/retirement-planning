/** The whole address in the address bar, or null when it has nothing after a "#". */
export const planLinkInAddressBar = () =>
  location.hash === "" ? null : location.href;

export function clearPlanLinkFromAddressBar(planLink: string) {
  // Another link may have been pasted over this one a moment ago.
  if (planLinkInAddressBar() === planLink)
    history.replaceState(null, "", location.pathname + location.search);
}
