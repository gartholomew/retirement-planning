/**
 * A browser's local storage, holding this text as the stored plan. null when it holds none. It refuses each save while
 * `isFull` is true.
 */
export function storageHolding(text: string | null) {
  return {
    text,
    isFull: false,
    getItem() {
      return this.text;
    },
    setItem(_key: string, newText: string) {
      if (this.isFull) throw new DOMException("", "QuotaExceededError");
      this.text = newText;
    },
    removeItem() {
      this.text = null;
    },
  };
}

/** One fictional stored plan for each schema version, by its file's path. */
export const storedPlanFixtures = import.meta.glob<{
  schemaVersion: number;
  plan: unknown;
}>("/src/storedPlan/versions/*/fixture.json", {
  eager: true,
  import: "default",
});
