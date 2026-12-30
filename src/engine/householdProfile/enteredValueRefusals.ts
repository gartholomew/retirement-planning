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
import {
  partnerKeys,
  type PartnerKey,
} from "@/engine/householdProfile/partners";
import { schemaRefusals, type SchemaRefusalReason } from "@/engine/refusal";
import { retirementYearLimits } from "@/engine/retirementYearLimits";

/** Why the planner refuses a value entered in a household draft. */
export type EnteredValueRefusalReason =
  SchemaRefusalReason | CrossFieldHouseholdProfileRefusalReason;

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
    ...crossFieldHouseholdProfileRefusals(draft, balanceDate),
  ];
}

/** Why one of the household profile's cross-field rules refuses a value. */
type CrossFieldHouseholdProfileRefusalReason =
  /** Under 18 at the balance date. */
  | { kind: "under18" }
  /** Reaches more than the highest death age, 120, in the balance date's year. */
  | { kind: "noDeathAgeLeft" }
  | { kind: "tooManyYearsAbroad"; yearsSince18: number }
  /** An earnings table with a row the planner can't read. */
  | { kind: "flaggedEarningsTableRows" }
  /** Still working, with no year left to retire in. */
  | { kind: "noRetirementDateLeft" }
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
function crossFieldHouseholdProfileRefusals(
  { people, mortgage }: HouseholdDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldHouseholdProfileRefusalReason>[] {
  return [
    ...partnerKeys.flatMap((partnerKey) =>
      personRefusals(partnerKey, people[partnerKey], balanceDate),
    ),
    ...(mortgage ? mortgageRefusals(mortgage, balanceDate) : []),
  ];
}

function personRefusals(
  partnerKey: PartnerKey,
  person: PersonDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldHouseholdProfileRefusalReason>[] {
  return [
    ...ageRefusals(partnerKey, person, balanceDate),
    ...earningsTableRefusals(partnerKey, person, balanceDate),
    ...employerSharesRefusals(partnerKey, person, balanceDate),
  ];
}

/** What a person's age at the balance date rules out: their birth month, years abroad, or still working. */
function ageRefusals(
  partnerKey: PartnerKey,
  { born, isRetired, yearsAbroad }: PersonDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldHouseholdProfileRefusalReason>[] {
  if (born === null) return [];
  const refusals: HouseholdDraftRefusal<CrossFieldHouseholdProfileRefusalReason>[] =
    [];
  const yearsSince18 = ageAt(born, balanceDate) - 18;
  if (yearsSince18 < 0)
    refusals.push({
      path: `people.${partnerKey}.born`,
      reason: { kind: "under18" },
    });
  // A death age is at least the age reached in the balance date's year, so this one would leave none.
  else if (ageReachedIn(born, balanceDate.year) > maxDeathAge)
    refusals.push({
      path: `people.${partnerKey}.born`,
      reason: { kind: "noDeathAgeLeft" },
    });
  else if (yearsAbroad !== null && yearsAbroad > yearsSince18)
    refusals.push({
      path: `people.${partnerKey}.yearsAbroad`,
      reason: { kind: "tooManyYearsAbroad", yearsSince18 },
    });
  const { min: firstRetirementYear, max: lastRetirementYear } =
    retirementYearLimits(born, balanceDate);
  if (!isRetired && firstRetirementYear > lastRetirementYear)
    refusals.push({
      path: `people.${partnerKey}.isRetired`,
      reason: { kind: "noRetirementDateLeft" },
    });
  return refusals;
}

const earningsTableRefusals = (
  partnerKey: PartnerKey,
  { cppEarningsTable }: PersonDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldHouseholdProfileRefusalReason>[] =>
  readEarningsTable(cppEarningsTable, balanceDate).flaggedEarningsTableRows
    .length > 0
    ? [
        {
          path: `people.${partnerKey}.cppEarningsTable`,
          reason: { kind: "flaggedEarningsTableRows" },
        },
      ]
    : [];

function employerSharesRefusals(
  partnerKey: PartnerKey,
  { born, employerShares }: PersonDraft,
  balanceDate: YearMonth,
): HouseholdDraftRefusal<CrossFieldHouseholdProfileRefusalReason>[] {
  const purchaseYear = employerShares?.purchaseYear ?? null;
  if (purchaseYear === null) return [];
  const path = `people.${partnerKey}.employerShares.purchaseYear` as const;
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
): HouseholdDraftRefusal<CrossFieldHouseholdProfileRefusalReason>[] {
  const refusals: HouseholdDraftRefusal<CrossFieldHouseholdProfileRefusalReason>[] =
    [];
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
