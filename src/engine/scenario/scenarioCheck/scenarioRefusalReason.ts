import type { SchemaRefusalReason } from "@/engine/refusal";
import type { RepeatedIdRefusalReason } from "@/engine/repeatedIdRefusals";
import type { Limits } from "@/engine/scenario/scenarioCheck/limits";

/** Why the planner refuses a value in a scenario. */
export type ScenarioRefusalReason =
  | SchemaRefusalReason
  /** A working person's missing retirement date is refused this way too. */
  | { kind: "outsideLimits"; limits: Limits }
  /** Solving for the earliest retirement date with no one still working. */
  | { kind: "noRetirementDateToSolveFor" }
  /** A retirement date for someone already retired. */
  | { kind: "retirementDateOnceRetired" }
  /** An equity payout held by someone without employer shares. */
  | { kind: "noEmployerShares" }
  /** A mortgage prepayment without a mortgage. */
  | { kind: "noMortgage" }
  | { kind: "secondPrepaymentInAYear" }
  | RepeatedIdRefusalReason;
