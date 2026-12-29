export { rrspDeadlineIn } from "@/engine/rules/accounts";
export {
  defaultAssumptionValues,
  defaultAssumptions,
  minimumPrepayment,
} from "@/engine/rules/defaultAssumptions";
export { defaultRuleBook } from "@/engine/rules/defaultRuleBook";
export type { CppFigures } from "@/engine/rules/cpp";
export {
  // Only tests use it, as the TODO in ruleBook.ts says.
  /** @internal */
  lastPublishedTaxYear,
  ruleBook,
  type RuleBook,
} from "@/engine/rules/ruleBook";
export type {
  BcTaxFigures,
  FederalTaxFigures,
  SeniorsCreditFigures,
  ShrinkingCreditFigures,
  TaxBracket,
} from "@/engine/rules/tax";
