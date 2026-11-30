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
import type { Levers, PersonLevers } from "@/engine/schema/scenario";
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

export function leverRefusals(levers: Levers, limits: LeverLimits): Refusal[] {
  return [
    ...solvedForRefusals(levers, limits),
    ...refusalsUnlessInsideLimits(
      limits.retirementSpending,
      levers.retirementSpending,
      ["levers", "retirementSpending"],
    ),
    ...partners.flatMap((partner) =>
      personLeverRefusals(levers.people[partner], limits.people[partner], [
        "levers",
        "people",
        partner,
      ]),
    ),
  ];
}

export function leversInsideLimits(
  { people }: HouseholdProfile,
  levers: Levers,
  limits: LeverLimits,
): Levers {
  return {
    solvedFor: solvedForInsideLimits(levers, limits),
    retirementSpending: clamp(
      levers.retirementSpending,
      limits.retirementSpending,
    ),
    people: eachPartner((partner) =>
      personLeversInsideLimits(
        people[partner],
        levers.people[partner],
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

function solvedForRefusals(
  { solvedFor }: Levers,
  limits: LeverLimits,
): Refusal[] {
  return noDateToSolveFor(solvedFor, limits)
    ? [
        {
          path: ["levers", "solvedFor"],
          message: "No retirement date to solve for",
        },
      ]
    : [];
}

/** It solves for spending instead, as a new scenario does. */
function solvedForInsideLimits(
  { solvedFor }: Levers,
  limits: LeverLimits,
): Levers["solvedFor"] {
  return noDateToSolveFor(solvedFor, limits)
    ? "sustainableSpending"
    : solvedFor;
}

function personLeverRefusals(
  personLevers: PersonLevers,
  { plannedRetirementYear, ...otherLimits }: PersonLeverLimits,
  path: Path,
): Refusal[] {
  return [
    ...retirementYearRefusals(
      personLevers.plannedRetirementYear,
      plannedRetirementYear,
      [...path, "plannedRetirementYear"],
    ),
    ...refusalsUnlessEachInsideLimits(personLevers, otherLimits, path),
  ];
}

function personLeversInsideLimits(
  person: Person,
  personLevers: PersonLevers,
  { plannedRetirementYear, ...otherLimits }: PersonLeverLimits,
): PersonLevers {
  return {
    ...valuesInsideLimits(personLevers, otherLimits),
    plannedRetirementYear: retirementYearInsideLimits(
      person,
      personLevers.plannedRetirementYear,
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
  solvedFor: Levers["solvedFor"],
  { people }: LeverLimits,
) => {
  // Only someone still working has limits on their retirement date.
  const someoneWorking = partners.some(
    (partner) => people[partner].plannedRetirementYear !== null,
  );
  return solvedFor === "earliestRetirementDate" && !someoneWorking;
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
