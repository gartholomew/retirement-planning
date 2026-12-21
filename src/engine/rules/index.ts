export {
  defaultAssumptionValues,
  defaultAssumptions,
  minimumPrepayment,
} from "@/engine/rules/defaultAssumptions";
// Only tests use the exports below, so each is tagged @internal. The TODOs in ruleBook.ts name each one's first caller.
export {
  /** @internal */
  lastPublishedTaxYear,
  /** @internal */
  ruleBook,
  /** @internal */
  type RuleBook,
} from "@/engine/rules/ruleBook";
