/** A value the planner won't accept: where it is, and why. A screen that shows it puts the reason into words. */
export interface Refusal<Reason> {
  path: PropertyKey[];
  reason: Reason;
}
