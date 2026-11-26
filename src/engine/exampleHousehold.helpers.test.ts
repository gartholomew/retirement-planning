import {
  exampleHouseholdProfile,
  exampleScenario,
} from "@/engine/exampleHousehold";
import {
  householdProfileSchema,
  type HouseholdProfile,
  type Mortgage,
  type Person,
  type Scenario,
} from "@/engine/schema";

// Test helpers. A test sets every fact its expectations depend on, and the example household fills in the rest. The
// example household's own test keeps it valid.

/** The example household's profile with these changes. */
export const exampleProfileWith = (changes: DeepPartial<HouseholdProfile>) =>
  withChanges(exampleHouseholdProfile, changes);

/** The example household's scenario with these changes. */
export const exampleScenarioWith = (changes: DeepPartial<Scenario>) =>
  withChanges(exampleScenario, changes);

/** Every account empty, for a test that sets the balances it depends on. */
export const noInvestments = {
  rrsp: { balance: 0 },
  tfsa: { balance: 0 },
  nonRegistered: { balance: 0 },
} satisfies DeepPartial<Person>;

// FCAC, "Interest on mortgages", figure 1: $300,000 over 25 years at 2.50% is $1,343.90 a month.
// https://www.canada.ca/en/financial-consumer-agency/services/mortgages/interest-on-mortgages.html
export const fcacExampleMortgage: Mortgage = {
  balance: 300_000,
  rate: 0.025,
  regularPayment: 1_343.9,
  paymentsPerYear: 12,
  termEnd: { year: 2028, month: 6 },
  amountFirstBorrowed: 300_000,
};

// A household with FCAC's example mortgage passes validation, so a change that breaks the mortgage fails at import.
householdProfileSchema.parse({
  ...exampleHouseholdProfile,
  mortgage: fcacExampleMortgage,
});

/** `T` with every field optional, all the way down. An array is given whole. */
export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

/** Plain objects merge field by field. Anything else in `changes`, an array or null included, replaces. */
export function withChanges<T>(base: T, changes: NoInfer<DeepPartial<T>>): T;
export function withChanges(base: unknown, changes: unknown): unknown {
  if (!isPlainObject(base) || !isPlainObject(changes))
    return changes === undefined ? base : changes;
  return Object.fromEntries(
    Object.keys({ ...base, ...changes }).map((key) => [
      key,
      withChanges(base[key], changes[key]),
    ]),
  );
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
