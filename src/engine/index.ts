export { cppAt65 } from "@/engine/benefits";
export {
  ageReachedIn,
  monthsSinceYearZero,
  yearMonthSchema,
  type YearMonth,
} from "@/engine/dates";
export { defaultAssumptions } from "@/engine/defaultAssumptions";
export { minimumPrepayment } from "@/engine/minimumPrepayment";
export {
  exampleHouseholdProfile,
  exampleScenario,
} from "@/engine/exampleHousehold";
export {
  contributionRoomLeftIn,
  doesStatedRrspContributionRoomIncludeJanuaryAdditionIn,
  eachPartner,
  householdDraftCheck,
  householdProfileSchema,
  partnerKeys,
  perPartnerSchema,
  readEarningsTable,
  maxTotalTfsaDollarLimitsAt,
  rrspDeadlineIn,
  type FieldPath,
  type FlaggedEarningsTableRow,
  type HouseholdDraft,
  type HouseholdDraftRefusalReason,
  type HouseholdProfile,
  type PartnerKey,
  type PerPartner,
  type Person,
  type PersonDraft,
  type RegisteredAccountDraft,
  type RequiredField,
} from "@/engine/householdProfile";
export {
  runScenario,
  totalTaxAndPayrollDeductions,
  type AccountYear,
  type PersonYear,
  type Projection,
  type ProjectionYear,
  type RegisteredAccountYear,
} from "@/engine/projection";
export { schemaRefusals, type Refusal } from "@/engine/refusal";
export {
  repeatedIdRefusals,
  type RepeatedIdRefusalReason,
} from "@/engine/repeatedIdRefusals";
export { lastPublishedTaxYear } from "@/engine/ruleBook";
export {
  deathsOf,
  newScenario,
  realReturn,
  scenarioField,
  scenarioInsideLimits,
  scenarioRefusals,
  scenarioSchema,
  type KnockOnChange,
  type Limits,
  type Scenario,
  type ScenarioField,
  type ScenarioFieldPath,
  type ScenarioRefusalReason,
} from "@/engine/scenario";
// The Zod every schema in the app is built with, configured for the page's CSP.
export { z } from "@/engine/zod";
