export default {
  testRunner: "vitest",
  // A break in code that runs only as a file loads, such as a table of figures, reruns every test, so one file could
  // take many minutes.
  ignoreStatic: true,
  // tsc already refuses most of these: a string or an object emptied out no longer fits its type.
  mutator: { excludedMutations: ["StringLiteral", "ObjectLiteral"] },
  // Leaves half the cores for checks running in other worktrees.
  concurrency: "50%",
  cleanTempDir: "always",
  // The breaks no test caught are the result. A score would invite a target.
  reporters: ["clear-text"],
  clearTextReporter: {
    logTests: false,
    reportTests: false,
    reportScoreTable: false,
  },
};
