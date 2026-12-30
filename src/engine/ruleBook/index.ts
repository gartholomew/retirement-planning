export { defaultRuleBook } from "@/engine/ruleBook/defaultRuleBook";
export type { CppFigures } from "@/engine/ruleBook/cpp";
export {
  // Only tests use it, as the TODO in ruleBook.ts says.
  /** @internal */
  lastPublishedTaxYear,
  ruleBook,
  type RuleBook,
} from "@/engine/ruleBook/ruleBook";
export type {
  BcTaxFigures,
  FederalTaxFigures,
  SeniorsCreditFigures,
  ShrinkingCreditFigures,
  TaxBracket,
} from "@/engine/ruleBook/tax";
