import type { z } from "@/engine/zod";

/** A value the planner won't accept: where it is, and why. A screen that shows it puts the reason into words. */
export interface Refusal<Reason> {
  path: PropertyKey[];
  reason: Reason;
}

/** Why a schema refuses a value. */
export type SchemaRefusalReason =
  /** Not a finite number: NaN, Infinity, or another type of value. */
  | { kind: "notANumber" }
  | { kind: "notWhole" }
  | { kind: "notAboveZero" }
  | { kind: "belowMinimum"; minimum: number }
  /** Any other value a schema refuses, such as a blank name, an unknown key or a mortgage rate over 25%. */
  | { kind: "malformed" };

/** A refusal for each of a schema's issues, with the reason from the rule Zod reports it broke. */
export function schemaRefusals(
  issues: z.core.$ZodIssue[],
): Refusal<SchemaRefusalReason>[] {
  return issues.map((issue) => ({
    path: issue.path,
    reason: schemaRefusalReason(issue),
  }));
}

/**
 * A refusal as a Zod issue, with its path under `pathAbove`. No screen shows an issue's message, so it holds the reason
 * as JSON, for the console.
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

function schemaRefusalReason(issue: z.core.$ZodIssue): SchemaRefusalReason {
  // Zod reports a number that isn't whole as an int expected, and anything else that isn't a finite number as a number expected.
  if (issue.code === "invalid_type" && issue.expected === "int")
    return { kind: "notWhole" };
  if (issue.code === "invalid_type" && issue.expected === "number")
    return { kind: "notANumber" };
  // Each schema whose issues reach here sets an exclusive minimum only with positive(), at 0, so one reads as not above
  // zero. An inclusive minimum keeps its figure.
  if (
    issue.code === "too_small" &&
    (issue.origin === "number" || issue.origin === "int")
  )
    return issue.inclusive
      ? { kind: "belowMinimum", minimum: Number(issue.minimum) }
      : { kind: "notAboveZero" };
  return { kind: "malformed" };
}
