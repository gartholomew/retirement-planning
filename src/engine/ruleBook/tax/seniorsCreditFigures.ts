import type { ShrinkingCreditFigures } from "@/engine/ruleBook/tax/shrinkingCreditFigures";

/** The figures one government's seniors' credit amounts are worked out from. */
export interface SeniorsCreditFigures {
  readonly ageAmountFigures: ShrinkingCreditFigures;
  readonly maximumPensionIncomeAmount: number;
}
