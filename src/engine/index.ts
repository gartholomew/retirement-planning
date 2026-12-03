export {
  monthsSinceYearZero,
  openingYearOf,
  yearMonthSchema,
  type YearMonth,
} from "@/engine/dates";
export { deathAgeToDieIn } from "@/engine/deathAge";
export {
  exampleHouseholdProfile,
  exampleScenario,
} from "@/engine/exampleHousehold";
export {
  eachPartner,
  householdProfileSchema,
  partners,
  perPartner,
  type EmployerShares,
  type HouseholdProfile,
  type Mortgage,
  type NonRegisteredAccount,
  type Partner,
  type PerPartner,
  type Person,
  type RegisteredAccount,
} from "@/engine/householdProfile";
export {
  runScenario,
  type AccountKind,
  type AccountYear,
  type HouseholdYear,
  type PersonYear,
  type Projection,
} from "@/engine/projection";
export type { Refusal } from "@/engine/refusal";
export { defaultAssumptions, minimumPrepayment } from "@/engine/rules";
export {
  deathsOf,
  newScenario,
  realReturn,
  scenarioInsideLimits,
  scenarioLimits,
  scenarioRefusals,
  scenarioSchema,
  type Assumptions,
  type EquityPayout,
  type Headline,
  type KnockOnChange,
  type Limits,
  type MortgagePrepayment,
  type OneTimeCost,
  type PersonLevers,
  type Scenario,
  type ScenarioRefusalReason,
} from "@/engine/scenario";
// The Zod every schema in the app is built with, configured for the page's CSP.
export { z } from "@/engine/zod";
