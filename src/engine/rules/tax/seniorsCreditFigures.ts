import type { ShrinkingCreditFigures } from "@/engine/rules/tax/shrinkingCreditFigures";

/** The figures one government's seniors' credit amounts are worked out from. */
export interface SeniorsCreditFigures {
  readonly ageAmount: ShrinkingCreditFigures;
  readonly maximumPensionIncomeAmount: number;
}
