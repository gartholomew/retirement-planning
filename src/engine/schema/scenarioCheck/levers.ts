import type { YearMonth } from "@/engine/schema/dates";
import type {
  HouseholdProfile,
  Person,
} from "@/engine/schema/householdProfile";
import {
  eachPartner,
  partners,
  type PerPartner,
} from "@/engine/schema/partners";
import type { PersonLevers, Scenario } from "@/engine/schema/scenario";
import {
  clamp,
  refusalsUnlessEachInsideLimits,
  refusalsUnlessInsideLimits,
  valuesInsideLimits,
  type Limits,
  type Path,
  type Refusal,
} from "@/engine/schema/scenarioCheck/limits";

export interface LeverLimits {
  retirementSpending: Limits;
  people: PerPartner<PersonLeverLimits>;
}

interface PersonLeverLimits {
  /** null for someone already retired, whose retirement date is past. */
  plannedRetirementYear: Limits | null;
  partTimeYears: Limits;
  /** null for someone already retired, who is paid their household profile's part-time pay. */
  partTimePay: Limits | null;
  cppStartAge: Limits;
  oasStartAge: Limits;
}

/** The headline, retirement spending and each person's levers. */
type Levers = Pick<Scenario, "headline" | "retirementSpending" | "people">;

export function leverLimits({
  people,
  balanceDate,
}: HouseholdProfile): LeverLimits {
  return {
    retirementSpending: fixedLimits.retirementSpending,
    people: eachPartner((partner) =>
      personLeverLimits(people[partner], balanceDate),
    ),
  };
}

/** The headline, retirement spending and each person's levers. */
export function leverRefusals(
  scenario: Scenario,
  limits: LeverLimits,
): Refusal[] {
  return [
    ...headlineRefusals(scenario, limits),
    ...refusalsUnlessInsideLimits(
      limits.retirementSpending,
      scenario.retirementSpending,
      ["retirementSpending"],
    ),
    ...partners.flatMap((partner) =>
      personLeverRefusals(scenario.people[partner], limits.people[partner], [
        "people",
        partner,
      ]),
    ),
  ];
}

export function leversInsideLimits(
  { people }: HouseholdProfile,
  scenario: Scenario,
  limits: LeverLimits,
): Levers {
  return {
    headline: headlineInsideLimits(scenario, limits),
    retirementSpending: clamp(
      scenario.retirementSpending,
      limits.retirementSpending,
    ),
    people: eachPartner((partner) =>
      personLeversInsideLimits(
        people[partner],
        scenario.people[partner],
        limits.people[partner],
      ),
    ),
  };
}

function personLeverLimits(
  { retired, born, pay }: Person,
  balanceDate: YearMonth,
): PersonLeverLimits {
  // Someone already retired has no retirement date, and is paid their household profile's part-time pay.
  if (retired)
    return {
      ...fixedLimits.personLevers,
      plannedRetirementYear: null,
      partTimePay: null,
    };
  return {
    ...fixedLimits.personLevers,
    plannedRetirementYear: { min: balanceDate.year + 1, max: born.year + 70 },
    // Part-time pay is never more than career pay.
    partTimePay: { min: 0, max: pay },
  };
}

function headlineRefusals(
  { headline }: Scenario,
  limits: LeverLimits,
): Refusal[] {
  return noDateToSolveFor(headline, limits)
    ? [{ path: ["headline"], message: "No retirement date to solve for" }]
    : [];
}

/** It solves for spending instead, as a new scenario does. */
function headlineInsideLimits(
  { headline }: Scenario,
  limits: LeverLimits,
): Scenario["headline"] {
  return noDateToSolveFor(headline, limits) ? "sustainableSpending" : headline;
}

function personLeverRefusals(
  levers: PersonLevers,
  { plannedRetirementYear, ...otherLimits }: PersonLeverLimits,
  path: Path,
): Refusal[] {
  return [
    ...retirementYearRefusals(
      levers.plannedRetirementYear,
      plannedRetirementYear,
      [...path, "plannedRetirementYear"],
    ),
    ...refusalsUnlessEachInsideLimits(levers, otherLimits, path),
  ];
}

function personLeversInsideLimits(
  person: Person,
  levers: PersonLevers,
  { plannedRetirementYear, ...otherLimits }: PersonLeverLimits,
): PersonLevers {
  return {
    ...valuesInsideLimits(levers, otherLimits),
    plannedRetirementYear: retirementYearInsideLimits(
      person,
      levers.plannedRetirementYear,
      plannedRetirementYear,
    ),
  };
}

/** A working person's retirement date is inside its limits. Someone already retired has neither. */
function retirementYearRefusals(
  retirementYear: number | null,
  yearLimits: Limits | null,
  path: Path,
): Refusal[] {
  if (yearLimits)
    return refusalsUnlessInsideLimits(yearLimits, retirementYear, path);
  return retirementYear === null
    ? []
    : [{ path, message: "None for someone already retired" }];
}

/** Someone already retired has none. Someone working with none retires in the year they turn 65. */
function retirementYearInsideLimits(
  { born }: Person,
  retirementYear: number | null,
  yearLimits: Limits | null,
): number | null {
  return yearLimits && clamp(retirementYear ?? born.year + 65, yearLimits);
}

/** Solving for the earliest retirement date needs someone still working. */
const noDateToSolveFor = (
  headline: Scenario["headline"],
  { people }: LeverLimits,
) => {
  // Only someone still working has limits on their retirement date.
  const someoneWorking = partners.some(
    (partner) => people[partner].plannedRetirementYear !== null,
  );
  return headline === "earliestRetirementDate" && !someoneWorking;
};

// The same for every household.
const fixedLimits = {
  retirementSpending: { min: 30_000, max: 150_000 },
  personLevers: {
    partTimeYears: { min: 0, max: 10 },
    cppStartAge: { min: 60, max: 70 },
    oasStartAge: { min: 65, max: 70 },
  },
};
