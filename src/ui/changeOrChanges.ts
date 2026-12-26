/** The word after a number of changes: "1 change", "2 changes". */
export const changeOrChanges = (changeCount: number) =>
  changeCount === 1 ? "change" : "changes";
