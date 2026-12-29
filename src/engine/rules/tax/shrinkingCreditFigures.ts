/** The figures of a credit that's at its maximum up to a net income, then less by a share of each dollar above it. */
export interface ShrinkingCreditFigures {
  maximum: number;
  fullUpToNetIncome: number;
  reductionRate: number;
}
