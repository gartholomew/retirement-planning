/**
 * Asks the browser never to delete the stored plan to free up space, unless it has already agreed to. Firefox asks the
 * household for permission. Chrome decides without asking, by how much the site has been used. So Chrome can agree to a
 * later request after turning down an earlier one. A browser that blocks storage can refuse to answer, which changes
 * nothing, since it won't save the plan either.
 */
export async function requestPersistentStorage() {
  try {
    if (!(await navigator.storage.persisted()))
      await navigator.storage.persist();
  } catch {
    // The household is told when a save fails, whether or not the browser protects its storage.
  }
}
