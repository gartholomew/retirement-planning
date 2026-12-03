import type { Limits } from "@/engine/scenario/scenarioCheck/limits";

/** Why the planner refuses a value in a scenario. */
export type ScenarioRefusalReason =
  /** A working person's missing retirement date is refused this way too. */
  | { kind: "outsideLimits"; limits: Limits }
  /** Not a finite number: NaN, Infinity, or another type of value. */
  | { kind: "notANumber" }
  | { kind: "notWhole" }
  | { kind: "notAboveZero" }
  | { kind: "belowMinimum"; minimum: number }
  /** Any other value the scenario schema refuses, such as a blank id, an unknown key or a whole number too big to hold. */
  | { kind: "malformed" }
  /** Solving for the earliest retirement date with no one still working. */
  | { kind: "noRetirementDateToSolveFor" }
  /** A retirement date for someone already retired. */
  | { kind: "retirementDateOnceRetired" }
  /** An equity payout held by someone without employer shares. */
  | { kind: "noEmployerShares" }
  /** A mortgage prepayment without a mortgage. */
  | { kind: "noMortgage" }
  | { kind: "secondPrepaymentInAYear" }
  /** An id an earlier prepayment or one-time cost in the same list has. */
  | { kind: "repeatedId" };
