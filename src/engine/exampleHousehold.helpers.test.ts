import { exampleHouseholdProfile } from "@/engine/exampleHousehold";
import { newScenario } from "@/engine/newScenario";
import {
  householdProfileSchema,
  type HouseholdProfile,
  type Mortgage,
  type Person,
  type Scenario,
} from "@/engine/schema";

// Test helpers. A test sets every fact its expectations depend on. The example household's profile, and the new
// scenario for the profile a test builds, fill in the rest. The example household's own test keeps it valid.

/** The example household's profile with these changes. */
export const exampleProfileWith = (changes: DeepPartial<HouseholdProfile>) =>
  withChanges(exampleHouseholdProfile, changes);

/**
 * The new scenario for this profile with these changes. It agrees with the profile as the planner's would: someone
 * already retired has no retirement date.
 */
export const newScenarioWith = (
  profile: HouseholdProfile,
  changes: DeepPartial<Scenario>,
) => withChanges(newScenario(profile), changes);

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

/**
 * Fictional households at the edges the engine handles. Each passes validation, so an invalid one fails at import.
 */
export const testHouseholds = {
  "the example household": validProfileWith({}),
  "a large age gap": validProfileWith({
    people: {
      first: { born: { year: 1960, month: 5 }, retired: false },
      second: { born: { year: 1990, month: 1 } },
    },
  }),
  // Reaches 69 in the balance date's year, the oldest someone still working can be.
  "a partner working at 69": validProfileWith({
    balanceDate: { year: 2026, month: 9 },
    people: { first: { born: { year: 1957, month: 12 }, retired: false } },
  }),
  "an already-retired partner": validProfileWith({
    people: { first: { retired: true } },
  }),
  "both retired": validProfileWith({
    people: { first: { retired: true }, second: { retired: true } },
  }),
  "no mortgage": validProfileWith({ mortgage: null }),
  "no employer shares": validProfileWith({
    people: { first: { employerShares: null } },
  }),
  "a December balance date": validProfileWith({
    balanceDate: { year: 2026, month: 12 },
  }),
};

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

/** The example household's profile with these changes, which must pass validation. */
function validProfileWith(changes: DeepPartial<HouseholdProfile>) {
  return householdProfileSchema.parse(exampleProfileWith(changes));
}

// A function declaration, so the test households can use it as the file loads.
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
