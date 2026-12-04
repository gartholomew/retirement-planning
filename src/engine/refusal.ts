/** A value the planner won't accept: where it is, and why. A screen that shows it puts the reason into words. */
export interface Refusal<Reason> {
  path: PropertyKey[];
  reason: Reason;
}

/**
 * A refusal as a Zod issue, with its path under `pathAbove`. No screen words a schema's issues, so the issue's message
 * holds the reason as JSON, for the console.
 */
export function refusalIssue(
  { path, reason }: Refusal<unknown>,
  pathAbove: PropertyKey[],
) {
  return {
    code: "custom" as const,
    path: [...pathAbove, ...path],
    message: JSON.stringify(reason),
  };
}
