/** A value the planner won't accept: where it is, and why. */
export interface Refusal {
  path: PropertyKey[];
  message: string;
}
