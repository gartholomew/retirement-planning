import type { YearMonth } from "@/engine/dates";
import {
  eachPartner,
  partnerKeys,
  type HouseholdProfile,
  type Person,
  type PerPartner,
} from "@/engine/householdProfile";
import { retirementYearLimits } from "@/engine/retirementYearLimits";
import type { Levers, PersonLevers } from "@/engine/scenario/scenario";
import {
  clamp,
  recordCheck,
  refusalsUnlessInsideLimits,
  valueCheck,
  valueCheckByKey,
  type LimitCheckResult,
  type Limits,
  type Path,
} from "@/engine/scenario/scenarioCheck/limits";

export interface LeverLimits {
  retirementSpending: Limits;
  people: PerPartner<PersonLeverLimits>;
}

export function leverLimits({
  people,
  balanceDate,
}: HouseholdProfile): LeverLimits {
  return {
    retirementSpending: fixedLimits.retirementSpending,
    people: eachPartner((partnerKey) =>
      personLeverLimits(people[partnerKey], balanceDate),
    ),
  };
}

export function leversCheck(
  { people }: HouseholdProfile,
  levers: Levers,
  limits: LeverLimits,
): LimitCheckResult<Levers> {
  return recordCheck({
    solvedFor: solvedForCheck(levers.solvedFor, limits),
    retirementSpending: valueCheck(
      limits.retirementSpending,
      levers.retirementSpending,
      ["levers", "retirementSpending"],
    ),
    people: recordCheck(
      eachPartner((partnerKey) =>
        personLeversCheck(
          people[partnerKey],
          levers.people[partnerKey],
          limits.people[partnerKey],
          ["levers", "people", partnerKey],
        ),
      ),
    ),
  });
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

function personLeverLimits(
  { isRetired, born, pay }: Person,
  balanceDate: YearMonth,
): PersonLeverLimits {
  // Someone already retired has no retirement date, and is paid their household profile's part-time pay.
  if (isRetired)
    return {
      ...fixedLimits.personLevers,
      plannedRetirementYear: null,
      partTimePay: null,
    };
  return {
    ...fixedLimits.personLevers,
    plannedRetirementYear: retirementYearLimits(born, balanceDate),
    // Part-time pay is never more than career pay.
    partTimePay: { min: 0, max: pay },
  };
}

/**
 * Solving for the earliest retirement date needs someone still working. With no one working, it solves for spending
 * instead, as a new scenario does.
 */
function solvedForCheck(
  solvedFor: Levers["solvedFor"],
  { people }: LeverLimits,
): LimitCheckResult<Levers["solvedFor"]> {
  // Only someone still working has limits on their retirement date.
  const isSomeoneWorking = partnerKeys.some(
    (partnerKey) => people[partnerKey].plannedRetirementYear !== null,
  );
  if (solvedFor !== "earliestRetirementDate" || isSomeoneWorking)
    return { refusals: [], insideLimits: solvedFor };
  return {
    refusals: [
      {
        path: ["levers", "solvedFor"],
        reason: { kind: "noRetirementDateToSolveFor" },
      },
    ],
    insideLimits: "sustainableSpending",
  };
}

function personLeversCheck(
  person: Person,
  personLevers: PersonLevers,
  { plannedRetirementYear, ...otherLimits }: PersonLeverLimits,
  path: Path,
): LimitCheckResult<PersonLevers> {
  return recordCheck({
    plannedRetirementYear: retirementYearCheck(
      person,
      personLevers.plannedRetirementYear,
      plannedRetirementYear,
      [...path, "plannedRetirementYear"],
    ),
    ...valueCheckByKey(personLevers, otherLimits, path),
  });
}

/**
 * A working person's retirement date is inside its limits, and a missing one changes to the year they turn 65. Someone
 * already retired has none.
 */
function retirementYearCheck(
  { born }: Person,
  retirementYear: number | null,
  yearLimits: Limits | null,
  path: Path,
): LimitCheckResult<number | null> {
  if (yearLimits)
    return {
      refusals: refusalsUnlessInsideLimits(yearLimits, retirementYear, path),
      insideLimits: clamp(retirementYear ?? born.year + 65, yearLimits),
    };
  return {
    refusals:
      retirementYear === null
        ? []
        : [{ path, reason: { kind: "retirementDateOnceRetired" } }],
    insideLimits: null,
  };
}

// The same for every household.
const fixedLimits = {
  retirementSpending: { min: 30_000, max: 150_000 },
  personLevers: {
    partTimeYears: { min: 0, max: 10 },
    cppStartAge: { min: 60, max: 70 },
    oasStartAge: { min: 65, max: 70 },
  },
};
