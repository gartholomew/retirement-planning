import { defaultAssumptionValues } from "@/engine/defaultAssumptions";
import { ruleBook } from "@/engine/ruleBook/ruleBook";

/**
 * The rule book under the default assumptions, for a figure that belongs to no scenario. No scenario then sets the
 * growth of a year whose yearly figures aren't published yet.
 */
export const defaultRuleBook = ruleBook({
  inflation: () => defaultAssumptionValues.inflation,
  wageGrowth: () => defaultAssumptionValues.wageGrowth,
});
