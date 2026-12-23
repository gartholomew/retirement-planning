/**
 * Asks the browser never to delete the stored plan to free up space, unless it has already agreed to. Firefox asks the
 * household for permission. Chrome decides without asking, by how much the site has been used. So Chrome can agree to a
 * later request after turning down an earlier one.
 */
export async function requestPersistentStorage() {
  // PROTOTYPE: never asks, since nothing real is stored.
  if (location.hostname !== "") return;
  if (!(await navigator.storage.persisted())) await navigator.storage.persist();
}
