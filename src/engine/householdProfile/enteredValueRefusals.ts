import {
  ageAt,
  ageReachedIn,
  monthsSinceYearZero,
  type YearMonth,
} from "@/engine/dates";
import { maxDeathAge } from "@/engine/deathAge";
import { readEarningsTable } from "@/engine/householdProfile/earningsTable";
import {
  joinFieldPath,
  type HouseholdDraftRefusal,
} from "@/engine/householdProfile/householdDraftRefusal";
import {
  householdDraftSchema,
  type HouseholdDraft,
  type MortgageDraft,
  type PersonDraft,
} from "@/engine/householdProfile/householdProfile";
import { interestPerPayment } from "@/engine/householdProfile/mortgage";
import { partners, type Partner } from "@/engine/householdProfile/partners";
import { totalTfsaDollarLimitAt } from "@/engine/householdProfile/totalTfsaDollarLimit";
import { schemaRefusals, type SchemaRefusalReason } from "@/engine/refusal";
import { retirementYearLimits } from "@/engine/retirementDate";

/** Why the planner refuses a value entered in a household draft. */
export type EnteredValueRefusalReason =
  SchemaRefusalReason | CrossFieldProfileRefusalReason;

/**
 * Every value in the draft the household draft schema or one of the household profile's cross-field rules refuses. A
 * rule runs once every value it reads is entered.
 */
export function enteredValueRefusals(
  draft: HouseholdDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<EnteredValueRefusalReason>[] {
  return [
    ...schemaRefusals(
      householdDraftSchema.safeParse(draft).error?.issues ?? [],
    ).map(joinFieldPath),
    // The cross-field rules run even when the schema refuses a value, so a refused pay doesn't hide an age refusal.
    ...crossFieldProfileRefusals(draft, balanceDate),
  ];
}

/** Why one of the household profile's cross-field rules refuses a value. */
type CrossFieldProfileRefusalReason =
  /** Under 18 at the balance date. */
  | { kind: "under18" }
  /** Reaches more than the highest death age, 120, in the balance date's year. */
  | { kind: "noDeathAgeLeft" }
  | { kind: "tooManyYearsAbroad"; yearsSince18: number }
  /** An earnings table with a row the planner can't read. */
  | { kind: "flaggedEarningsTableRows" }
  /** Still working, with no year left to retire in. */
  | { kind: "noRetirementDateLeft" }
  /** More stated TFSA contribution room than the TFSA dollar limits they've been given add up to. */
  | { kind: "aboveTotalTfsaDollarLimit"; totalTfsaDollarLimit: number }
  /** Employer shares last bought in a year before the person was born. */
  | { kind: "purchasedBeforeBirth" }
  /** Employer shares last bought in a year after the balance date's. */
  | { kind: "purchasedAfterBalanceDate" }
  /** A mortgage's regular payment that doesn't cover a payment's interest. */
  | { kind: "interestNotCovered" }
  /** A mortgage term that ended before the balance date. */
  | { kind: "termEnded" }
  /** A mortgage term that ends more than 10 years after the balance date. */
  | { kind: "termOver10Years" }
  | { kind: "firstBorrowedBelowBalance" };

/** Every value the household profile's cross-field rules refuse in the draft. */
function crossFieldProfileRefusals(
  { people, mortgage }: HouseholdDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldProfileRefusalReason>[] {
  return [
    ...partners.flatMap((partner) =>
      personRefusals(partner, people[partner], balanceDate),
    ),
    ...(mortgage ? mortgageRefusals(mortgage, balanceDate) : []),
  ];
}

function personRefusals(
  partner: Partner,
  person: PersonDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldProfileRefusalReason>[] {
  return [
    ...ageRefusals(partner, person, balanceDate),
    ...earningsTableRefusals(partner, person, balanceDate),
    ...tfsaContributionRoomRefusals(partner, person, balanceDate),
    ...employerSharesRefusals(partner, person, balanceDate),
  ];
}

/** What a person's age at the balance date rules out: their birth month, years abroad, or still working. */
function ageRefusals(
  partner: Partner,
  { born, retired, yearsAbroad }: PersonDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldProfileRefusalReason>[] {
  if (born === null) return [];
  const refusals: HouseholdDraftRefusal<CrossFieldProfileRefusalReason>[] = [];
  const yearsSince18 = ageAt(born, balanceDate) - 18;
  if (yearsSince18 < 0)
    refusals.push({
      path: `people.${partner}.born`,
      reason: { kind: "under18" },
    });
  // A death age is at least the age reached in the balance date's year, so this one would leave none.
  else if (ageReachedIn(born, balanceDate.year) > maxDeathAge)
    refusals.push({
      path: `people.${partner}.born`,
      reason: { kind: "noDeathAgeLeft" },
    });
  else if (yearsAbroad !== null && yearsAbroad > yearsSince18)
    refusals.push({
      path: `people.${partner}.yearsAbroad`,
      reason: { kind: "tooManyYearsAbroad", yearsSince18 },
    });
  const { min: firstRetirementYear, max: lastRetirementYear } =
    retirementYearLimits(born, balanceDate);
  if (!retired && firstRetirementYear > lastRetirementYear)
    refusals.push({
      path: `people.${partner}.retired`,
      reason: { kind: "noRetirementDateLeft" },
    });
  return refusals;
}

const earningsTableRefusals = (
  partner: Partner,
  { cppEarningsTable }: PersonDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldProfileRefusalReason>[] =>
  readEarningsTable(cppEarningsTable, balanceDate).flaggedEarningsTableRows
    .length > 0
    ? [
        {
          path: `people.${partner}.cppEarningsTable`,
          reason: { kind: "flaggedEarningsTableRows" },
        },
      ]
    : [];

function tfsaContributionRoomRefusals(
  partner: Partner,
  { born, tfsa: { statedContributionRoom } }: PersonDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldProfileRefusalReason>[] {
  if (born === null || statedContributionRoom === null) return [];
  const totalTfsaDollarLimit = totalTfsaDollarLimitAt(balanceDate, born);
  return statedContributionRoom > totalTfsaDollarLimit
    ? [
        {
          path: `people.${partner}.tfsa.statedContributionRoom`,
          reason: { kind: "aboveTotalTfsaDollarLimit", totalTfsaDollarLimit },
        },
      ]
    : [];
}

function employerSharesRefusals(
  partner: Partner,
  { born, employerShares }: PersonDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldProfileRefusalReason>[] {
  const purchaseYear = employerShares?.purchaseYear ?? null;
  if (purchaseYear === null) return [];
  const path = `people.${partner}.employerShares.purchaseYear` as const;
  if (born !== null && purchaseYear < born.year)
    return [{ path, reason: { kind: "purchasedBeforeBirth" } }];
  if (purchaseYear > balanceDate.year)
    return [{ path, reason: { kind: "purchasedAfterBalanceDate" } }];
  return [];
}

function mortgageRefusals(
  {
    balance,
    rate,
    regularPayment,
    paymentsPerYear,
    termEnd,
    amountFirstBorrowed,
  }: MortgageDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldProfileRefusalReason>[] {
  const refusals: HouseholdDraftRefusal<CrossFieldProfileRefusalReason>[] = [];
  if (
    balance !== null &&
    rate !== null &&
    paymentsPerYear !== null &&
    regularPayment !== null &&
    regularPayment <= interestPerPayment({ balance, rate, paymentsPerYear })
  )
    refusals.push({
      path: "mortgage.regularPayment",
      reason: { kind: "interestNotCovered" },
    });
  if (termEnd !== null) {
    const termMonths =
      monthsSinceYearZero(termEnd) - monthsSinceYearZero(balanceDate);
    if (termMonths < 0)
      refusals.push({
        path: "mortgage.termEnd",
        reason: { kind: "termEnded" },
      });
    if (termMonths > 120)
      refusals.push({
        path: "mortgage.termEnd",
        reason: { kind: "termOver10Years" },
      });
  }
  if (
    balance !== null &&
    amountFirstBorrowed !== null &&
    amountFirstBorrowed < balance
  )
    refusals.push({
      path: "mortgage.amountFirstBorrowed",
      reason: { kind: "firstBorrowedBelowBalance" },
    });
  return refusals;
}
