import { ageAt, monthsSinceYearZero, type YearMonth } from "@/engine/dates";
import { deathAgeToDieIn, maxDeathAge } from "@/engine/deathAge";
import type {
  HouseholdProfile,
  Mortgage,
  Person,
} from "@/engine/householdProfile/householdProfile";
import { interestPerPayment } from "@/engine/householdProfile/mortgage";
import { partners, type Partner } from "@/engine/householdProfile/partners";
import type { Refusal } from "@/engine/refusal";

/** Why one of the household profile's cross-field rules refuses a value. */
export type CrossFieldProfileRefusalReason =
  /** Under 18 at the balance date. */
  | { kind: "under18" }
  /** Reaches more than the highest death age, 120, in the balance date's year. */
  | { kind: "noDeathAgeLeft" }
  | { kind: "tooManyYearsAbroad"; yearsSince18: number }
  /** Still working, and reaches 70 or more in the balance date's year. */
  | { kind: "noRetirementDateLeft" }
  /** Employer shares last bought in a year after the balance date's. */
  | { kind: "purchasedAfterBalanceDate" }
  /** A mortgage's regular payment that doesn't cover a payment's interest. */
  | { kind: "interestNotCovered" }
  /** A mortgage term that ended before the balance date. */
  | { kind: "termEnded" }
  /** A mortgage term that ends more than 10 years after the balance date. */
  | { kind: "termOver10Years" }
  | { kind: "firstBorrowedBelowBalance" };

/** Every value the household profile's cross-field rules refuse. */
export function crossFieldProfileRefusals({
  people,
  mortgage,
  balanceDate,
}: HouseholdProfile): Refusal<CrossFieldProfileRefusalReason>[] {
  return [
    ...partners.flatMap((partner) =>
      personRefusals(partner, people[partner], balanceDate),
    ),
    ...(mortgage ? mortgageRefusals(mortgage, balanceDate) : []),
  ];
}

function personRefusals(
  partner: Partner,
  person: Person,
  balanceDate: YearMonth,
): Refusal<CrossFieldProfileRefusalReason>[] {
  const refusals: Refusal<CrossFieldProfileRefusalReason>[] = [];
  const yearsSince18 = ageAt(person.born, balanceDate) - 18;
  if (yearsSince18 < 0)
    refusals.push({
      path: ["people", partner, "born"],
      reason: { kind: "under18" },
    });
  // A death age is at least the age reached in the balance date's year, so this one would leave none.
  else if (deathAgeToDieIn(person.born, balanceDate.year) > maxDeathAge)
    refusals.push({
      path: ["people", partner, "born"],
      reason: { kind: "noDeathAgeLeft" },
    });
  else if (person.yearsAbroad > yearsSince18)
    refusals.push({
      path: ["people", partner, "yearsAbroad"],
      reason: { kind: "tooManyYearsAbroad", yearsSince18 },
    });
  // A retirement date is from the year after the balance date's to the year they turn 70.
  if (!person.retired && balanceDate.year - person.born.year >= 70)
    refusals.push({
      path: ["people", partner, "retired"],
      reason: { kind: "noRetirementDateLeft" },
    });
  if ((person.employerShares?.purchaseYear ?? 0) > balanceDate.year)
    refusals.push({
      path: ["people", partner, "employerShares", "purchaseYear"],
      reason: { kind: "purchasedAfterBalanceDate" },
    });
  return refusals;
}

function mortgageRefusals(
  mortgage: Mortgage,
  balanceDate: YearMonth,
): Refusal<CrossFieldProfileRefusalReason>[] {
  const refusals: Refusal<CrossFieldProfileRefusalReason>[] = [];
  if (mortgage.regularPayment <= interestPerPayment(mortgage))
    refusals.push({
      path: ["mortgage", "regularPayment"],
      reason: { kind: "interestNotCovered" },
    });
  const termMonths =
    monthsSinceYearZero(mortgage.termEnd) - monthsSinceYearZero(balanceDate);
  if (termMonths < 0)
    refusals.push({
      path: ["mortgage", "termEnd"],
      reason: { kind: "termEnded" },
    });
  if (termMonths > 120)
    refusals.push({
      path: ["mortgage", "termEnd"],
      reason: { kind: "termOver10Years" },
    });
  if (mortgage.amountFirstBorrowed < mortgage.balance)
    refusals.push({
      path: ["mortgage", "amountFirstBorrowed"],
      reason: { kind: "firstBorrowedBelowBalance" },
    });
  return refusals;
}
