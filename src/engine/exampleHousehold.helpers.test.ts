import { ageReachedIn } from "@/engine/dates";
import {
  exampleHouseholdProfile,
  exampleScenario,
} from "@/engine/exampleHousehold";
import {
  eachPartner,
  householdDraftCheck,
  type HouseholdProfile,
} from "@/engine/householdProfile";
import {
  newScenario,
  scenarioRefusals,
  type Scenario,
} from "@/engine/scenario";

// Test helpers. A test names every fact its expectations depend on, by value or by a name such as `bothRetired`. The
// example household's profile, and the new scenario for the household profile a test builds, fill in the rest. The
// example household's own test keeps it valid.

/** The example household's profile with these facts, a later fact winning over an earlier one. */
export const exampleHouseholdProfileWith = (
  ...facts: DeepPartial<HouseholdProfile>[]
) => withFacts(exampleHouseholdProfile, ...facts);

/**
 * The new scenario for this household profile with these facts, a later fact winning over an earlier one. A fact given
 * as a function of a household profile, such as `bothDyingIn(2029)`, is called with `householdProfile`. The scenario
 * agrees with the household profile as the planner's would: someone already retired has no retirement date.
 */
export const newScenarioWith = (
  householdProfile: HouseholdProfile,
  ...facts: (
    | DeepPartial<Scenario>
    | ((householdProfile: HouseholdProfile) => DeepPartial<Scenario>)
  )[]
) =>
  withFacts(
    newScenario(householdProfile),
    ...facts.map((fact) =>
      typeof fact === "function" ? fact(householdProfile) : fact,
    ),
  );

/** Both people already retired at the balance date. */
export const bothRetired = {
  people: { partnerA: { isRetired: true }, partnerB: { isRetired: true } },
} satisfies DeepPartial<HouseholdProfile>;

/** Both people still in their career job at the balance date. */
export const bothWorking = {
  people: { partnerA: { isRetired: false }, partnerB: { isRetired: false } },
} satisfies DeepPartial<HouseholdProfile>;

/** Both people dying at the end of `year`: a fact for `newScenarioWith`, worked out from its household profile. */
export const bothDyingIn =
  (year: number) =>
  (householdProfile: HouseholdProfile): DeepPartial<Scenario> => ({
    assumptions: {
      deathAges: eachPartner((partnerKey) =>
        ageReachedIn(householdProfile.people[partnerKey].born, year),
      ),
    },
  });

/** Both people retiring at the start of `year`. */
export const bothRetiringIn = (year: number) =>
  ({
    levers: {
      people: {
        partnerA: { plannedRetirementYear: year },
        partnerB: { plannedRetirementYear: year },
      },
    },
  }) satisfies DeepPartial<Scenario>;

/** Every account of both people empty, for a test that sets the balances it depends on in a later fact. */
export const noInvestments = {
  people: {
    partnerA: {
      rrsp: { balance: 0 },
      tfsa: { balance: 0 },
      nonRegistered: { balance: 0 },
    },
    partnerB: {
      rrsp: { balance: 0 },
      tfsa: { balance: 0 },
      nonRegistered: { balance: 0 },
    },
  },
} satisfies DeepPartial<HouseholdProfile>;

/** An RRSP's or TFSA's contribution room fields, with this amount left and every contribution counted by the CRA. */
export const contributionRoomFieldsWith = (amountLeft: number) => ({
  statedContributionRoom: amountLeft,
  uncountedContributions: 0,
});

// FCAC, "Interest on mortgages", figure 1: $300,000 over 25 years at 2.50% is $1,343.90 a month.
// https://www.canada.ca/en/financial-consumer-agency/services/mortgages/interest-on-mortgages.html
// TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: typed through HouseholdProfile, since no
// app code outside the household profile module imports Mortgage; type it as Mortgage.
export const fcacExampleMortgage: NonNullable<HouseholdProfile["mortgage"]> = {
  balance: 300_000,
  rate: 0.025,
  regularPayment: 1_343.9,
  paymentsPerYear: 12,
  termEnd: { year: 2028, month: 6 },
  amountFirstBorrowed: 300_000,
};

// A household with FCAC's example mortgage passes validation, so a change that breaks the mortgage fails at import.
validHouseholdProfileWith({ mortgage: fcacExampleMortgage });

/**
 * Fictional households at the edges the engine handles, each with a scenario, for the tests of what holds in every
 * household. Each passes validation, so an invalid one fails at import.
 */
export const testHouseholds = {
  "the example household": validHousehold(
    validHouseholdProfileWith(),
    exampleScenario,
  ),
  "a large age gap": testHouseholdWith({
    people: {
      partnerA: { born: { year: 1960, month: 5 }, isRetired: false },
      partnerB: { born: { year: 1990, month: 1 } },
    },
  }),
  "both retiring before 60": testHouseholdWith(
    {
      people: {
        partnerA: { born: { year: 1985, month: 3 }, isRetired: false },
        partnerB: { born: { year: 1987, month: 8 }, isRetired: false },
      },
    },
    {
      levers: {
        people: {
          // They retire at 55 and 57.
          partnerA: { plannedRetirementYear: 2040 },
          partnerB: { plannedRetirementYear: 2044 },
        },
      },
    },
  ),
  // Reaches 69 in the balance date's year, the oldest someone still working can be.
  "a partner working at 69": testHouseholdWith({
    balanceDate: { year: 2026, month: 9 },
    people: { partnerA: { born: { year: 1957, month: 12 }, isRetired: false } },
  }),
  "an already-retired partner": testHouseholdWith({
    people: { partnerA: { isRetired: true } },
  }),
  "both retired": testHouseholdWith(bothRetired),
  "both retired with a RRIF": testHouseholdWith({
    people: {
      partnerA: { born: { year: 1950, month: 4 }, isRetired: true },
      partnerB: { born: { year: 1953, month: 11 }, isRetired: true },
    },
  }),
  "no mortgage": testHouseholdWith({ mortgage: null }),
  "no employer shares": testHouseholdWith({
    people: { partnerA: { employerShares: null } },
  }),
  "a December balance date": testHouseholdWith({
    balanceDate: { year: 2026, month: 12 },
  }),
  "contributions above contribution room in February": testHouseholdWith({
    balanceDate: { year: 2027, month: 2 },
    people: {
      partnerA: {
        // Still above it once 1 January's addition, at most 2027's RRSP dollar limit of $35,390, is made.
        rrsp: { statedContributionRoom: 0, uncountedContributions: 60_000 },
        tfsa: { statedContributionRoom: 0, uncountedContributions: 20_000 },
      },
    },
  }),
};

/** `T` with every field optional, all the way down. An array is given whole. */
export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

/**
 * `base` with each of these facts in turn. Plain objects merge field by field. Anything else in a fact, an array or
 * null included, replaces.
 */
export function withFacts<T>(base: T, ...facts: NoInfer<DeepPartial<T>>[]): T;
export function withFacts(base: unknown, ...facts: unknown[]): unknown {
  return facts.reduce(withFact, base);
}

/** The example household's profile with these facts, which must pass validation. */
function validHouseholdProfileWith(...facts: DeepPartial<HouseholdProfile>[]) {
  const householdProfile = exampleHouseholdProfileWith(...facts);
  const { balanceDate, ...draft } = householdProfile;
  const { refusals } = householdDraftCheck(draft, balanceDate);
  if (refusals.length > 0)
    throw new Error(
      `The household profile has refusals: ${JSON.stringify(refusals)}`,
    );
  return householdProfile;
}

/** The example household with these facts, and its new scenario with these. Both must pass validation. */
function testHouseholdWith(
  householdProfileFacts: DeepPartial<HouseholdProfile>,
  scenarioFacts: DeepPartial<Scenario> = {},
) {
  const householdProfile = validHouseholdProfileWith(householdProfileFacts);
  return validHousehold(
    householdProfile,
    newScenarioWith(householdProfile, scenarioFacts),
  );
}

/** A household profile and a scenario for it, which must pass validation. */
function validHousehold(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
) {
  const refusals = scenarioRefusals(householdProfile, scenario);
  if (refusals.length > 0)
    throw new Error(`The scenario has refusals: ${JSON.stringify(refusals)}`);
  return { householdProfile, scenario };
}

// Function declarations, so the test households can use them as the file loads.

function withFact(base: unknown, fact: unknown): unknown {
  if (!isPlainObject(base) || !isPlainObject(fact))
    return fact === undefined ? base : fact;
  return Object.fromEntries(
    Object.keys({ ...base, ...fact }).map((key) => [
      key,
      withFact(base[key], fact[key]),
    ]),
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
