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
  valueInsideRange,
  valuesInsideRanges,
  type KnockOnChangeRecorder,
} from "@/engine/schema/scenarioCheck/knockOnChanges";
import {
  refusalsUnlessEachInRange,
  refusalsUnlessInRange,
  type Path,
  type Range,
  type Refusal,
} from "@/engine/schema/scenarioCheck/ranges";

export interface LeverLimits {
  retirementSpending: Range;
  people: PerPartner<PersonLeverLimits>;
}

interface PersonLeverLimits {
  /** null for someone already retired, whose retirement date is past. */
  plannedRetirementYear: Range | null;
  partTimeYears: Range;
  /** null for someone already retired, who is paid their household profile's part-time pay. */
  partTimePay: Range | null;
  cppStartAge: Range;
  oasStartAge: Range;
}

export function leverLimits({
  people,
  balanceDate,
}: HouseholdProfile): LeverLimits {
  return {
    retirementSpending: fixedRanges.retirementSpending,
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
    ...refusalsUnlessInRange(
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

/** The headline, retirement spending and each person's levers. */
export function leversInsideLimits(
  { people }: HouseholdProfile,
  scenario: Scenario,
  limits: LeverLimits,
  recorder: KnockOnChangeRecorder,
): Pick<Scenario, "headline" | "retirementSpending" | "people"> {
  return {
    headline: recorder.moved(
      ["headline"],
      scenario.headline,
      headlineInside(scenario.headline, limits),
    ),
    retirementSpending: valueInsideRange(
      limits.retirementSpending,
      scenario.retirementSpending,
      ["retirementSpending"],
      recorder,
    ),
    people: eachPartner((partner) =>
      personLeversInsideLimits(
        people[partner],
        scenario.people[partner],
        limits.people[partner],
        ["people", partner],
        recorder,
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
      ...fixedRanges.personLevers,
      plannedRetirementYear: null,
      partTimePay: null,
    };
  return {
    ...fixedRanges.personLevers,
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
function headlineInside(
  headline: Scenario["headline"],
  limits: LeverLimits,
): Scenario["headline"] {
  return noDateToSolveFor(headline, limits) ? "sustainableSpending" : headline;
}

function personLeverRefusals(
  levers: PersonLevers,
  { plannedRetirementYear, ...ranges }: PersonLeverLimits,
  path: Path,
): Refusal[] {
  return [
    ...retirementYearRefusals(
      levers.plannedRetirementYear,
      plannedRetirementYear,
      [...path, "plannedRetirementYear"],
    ),
    ...refusalsUnlessEachInRange(levers, ranges, path),
  ];
}

function personLeversInsideLimits(
  person: Person,
  levers: PersonLevers,
  { plannedRetirementYear, ...ranges }: PersonLeverLimits,
  path: Path,
  recorder: KnockOnChangeRecorder,
): PersonLevers {
  return {
    ...levers,
    plannedRetirementYear: recorder.moved(
      [...path, "plannedRetirementYear"],
      levers.plannedRetirementYear,
      retirementYearInsideRange(
        person,
        levers.plannedRetirementYear,
        plannedRetirementYear,
      ),
    ),
    ...valuesInsideRanges(levers, ranges, path, recorder),
  };
}

/** A working person's retirement date is within their range. Someone already retired has neither. */
function retirementYearRefusals(
  year: number | null,
  range: Range | null,
  path: Path,
): Refusal[] {
  if (range) return refusalsUnlessInRange(range, year, path);
  return year === null
    ? []
    : [{ path, message: "None for someone already retired" }];
}

/** Someone already retired has none. Someone working with none retires in the year they turn 65. */
function retirementYearInsideRange(
  { born }: Person,
  year: number | null,
  range: Range | null,
): number | null {
  return range && clamp(year ?? born.year + 65, range);
}

/** Solving for the earliest retirement date needs someone still working. */
const noDateToSolveFor = (
  headline: Scenario["headline"],
  { people }: LeverLimits,
) =>
  headline === "earliestRetirementDate" &&
  !partners.some((partner) => people[partner].plannedRetirementYear);

// The same for every household.
const fixedRanges = {
  retirementSpending: { min: 30_000, max: 150_000 },
  personLevers: {
    partTimeYears: { min: 0, max: 10 },
    cppStartAge: { min: 60, max: 70 },
    oasStartAge: { min: 65, max: 70 },
  },
};
