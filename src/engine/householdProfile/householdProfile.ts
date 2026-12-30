import { yearMonthSchema, type YearMonth } from "@/engine/dates";
import {
  perPartnerSchema,
  type PerPartner,
} from "@/engine/householdProfile/partners";
import { z } from "@/engine/zod";

/**
 * The facts about a household that every projection starts from. Amounts are dollars. A blank amount is stored
 * as 0, which is what the projection counts it as.
 */
export interface HouseholdProfile {
  people: PerPartner<Person>;
  /** Household spending a year while working, in today's dollars: everything but mortgage payments. */
  spendingWhileWorking: number;
  /** null when there's no mortgage. */
  mortgage: Mortgage | null;
  /** The latest month that any balances were last updated, taken as at its end. Every projection starts there. */
  balanceDate: YearMonth;
}

export interface Person {
  /** First name or nickname. */
  name: string;
  born: YearMonth;
  /** Retired from their career job, maybe working part-time. */
  isRetired: boolean;
  /** Gross pay a year, in today's dollars: career pay, or for someone retired their part-time pay. */
  pay: number;
  /** The earnings table pasted from the Statement of Contributions, or typed "year amount" lines. */
  cppEarningsTable: string;
  /** Whole years lived outside Canada since turning 18. */
  yearsAbroad: number;
  /** An RRSP or the RRIF it became, with any spousal RRSP its owner's. */
  rrsp: RegisteredAccount;
  tfsa: RegisteredAccount;
  nonRegistered: NonRegisteredAccount;
  /** null when they hold no shares in an employer. */
  employerShares: EmployerShares | null;
}

export interface Mortgage extends InterestTerms {
  /** Principal and interest, each payment. */
  regularPayment: number;
  /** The last month of the current term. */
  termEnd: YearMonth;
  amountFirstBorrowed: number;
}

/** What a mortgage's interest each payment comes from. */
export interface InterestTerms {
  /** Owed at the balance date. */
  balance: number;
  /** The yearly rate, compounded half-yearly, as a fraction: 0.0419 is 4.19%. */
  rate: number;
  paymentsPerYear: 12 | 24 | 26 | 52;
}

/**
 * A household profile still being entered: any number or month may be blank, as null, and it has no balance date
 * yet.
 */
export type HouseholdDraft = Draft<Omit<HouseholdProfile, "balanceDate">>;

export type PersonDraft = Draft<Person>;

/** An account with contribution room. */
export interface RegisteredAccount {
  /** At the balance date. */
  balance: number;
  /** The contribution room the CRA shows. */
  statedContributionRoom: number;
  /** Contributions the CRA hasn't subtracted from the stated contribution room yet. */
  uncountedContributions: number;
}

export type RegisteredAccountDraft = Draft<RegisteredAccount>;

export type MortgageDraft = Draft<Mortgage>;

/**
 * A field's path in `T`, its keys joined with dots, such as `rrsp.balance` in a person. A path ends at a `Leaf`. By
 * default, a month is one field, since its refusals are its own, not its year's or month's.
 */
export type FieldPath<T, Leaf = YearMonth | number | string | boolean> = {
  [K in keyof T & string]: NonNullable<T[K]> extends Leaf
    ? K
    : `${K}.${FieldPath<NonNullable<T[K]>, Leaf>}`;
}[keyof T & string];

export const householdProfileSchema = householdSchemaOf(
  "undatedHouseholdProfile",
).extend({
  balanceDate: yearMonthSchema,
});

export const householdDraftSchema = householdSchemaOf("householdDraft");

interface NonRegisteredAccount {
  /** Its value at the balance date, cash included. */
  balance: number;
  /** What was paid in, as the statement shows it. */
  bookValue: number;
}

interface EmployerShares {
  /** The year of the most recent purchase. */
  purchaseYear: number;
}

/** `T` as it's entered: every number and month may be blank, as null. */
type Draft<T> = T extends number | YearMonth
  ? T | null
  : T extends object
    ? { [K in keyof T]: Draft<T[K]> }
    : T;

/** The household profile's schema without its balance date, or a household draft's, where each number and month may be null. */
function householdSchemaOf<
  HouseholdKind extends "undatedHouseholdProfile" | "householdDraft",
>(householdKind: HouseholdKind) {
  const isDraft = householdKind === "householdDraft";
  const blankable = <T extends z.ZodType>(
    schema: T,
  ): HouseholdKind extends "householdDraft" ? z.ZodNullable<T> : T =>
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- isDraft says whether householdKind is "householdDraft", but checking isDraft doesn't narrow HouseholdKind.
    (isDraft
      ? schema.nullable()
      : schema) as HouseholdKind extends "householdDraft"
      ? z.ZodNullable<T>
      : T;
  const dollars = blankable(z.number().nonnegative());
  const registeredAccountSchema = z.strictObject({
    balance: dollars,
    statedContributionRoom: dollars,
    uncountedContributions: dollars,
  });
  const personSchema = z.strictObject({
    // A draft's blank name is a missing field, not a refused one.
    name: isDraft ? z.string() : z.string().regex(/\S/),
    born: blankable(yearMonthSchema),
    // eslint-disable-next-line unicorn/consistent-boolean-name -- The value is the field's schema, not a boolean.
    isRetired: z.boolean(),
    pay: dollars,
    cppEarningsTable: z.string(),
    yearsAbroad: blankable(z.int().nonnegative()),
    rrsp: registeredAccountSchema,
    tfsa: registeredAccountSchema,
    nonRegistered: z.strictObject({ balance: dollars, bookValue: dollars }),
    employerShares: z
      .strictObject({ purchaseYear: blankable(z.int()) })
      .nullable(),
  });
  const mortgageSchema = z.strictObject({
    balance: blankable(z.number().positive()),
    rate: blankable(z.number().positive().max(0.25)),
    regularPayment: blankable(z.number().positive()),
    paymentsPerYear: blankable(z.literal([12, 24, 26, 52])),
    termEnd: blankable(yearMonthSchema),
    amountFirstBorrowed: dollars,
  });
  return z.strictObject({
    people: perPartnerSchema(personSchema),
    spendingWhileWorking: dollars,
    mortgage: mortgageSchema.nullable(),
  });
}
