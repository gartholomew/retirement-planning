/** A browser's local storage, holding this text as the stored plan. null when it holds none. */
export function storageHolding(text: string | null) {
  return {
    text,
    getItem() {
      return this.text;
    },
    setItem(_key: string, newText: string) {
      this.text = newText;
    },
    removeItem() {
      this.text = null;
    },
  };
}
