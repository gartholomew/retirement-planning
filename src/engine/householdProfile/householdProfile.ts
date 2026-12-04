import { yearMonthSchema, type YearMonth } from "@/engine/dates";
import { crossFieldProfileRefusals } from "@/engine/householdProfile/crossFieldProfileRefusals";
import {
  perPartner,
  type PerPartner,
} from "@/engine/householdProfile/partners";
import { refusalIssue } from "@/engine/refusal";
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
  retired: boolean;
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

/** An account with contribution room. */
export interface RegisteredAccount {
  /** At the balance date. */
  balance: number;
  /** Contribution room left at the balance date. */
  roomLeft: number;
}

export interface NonRegisteredAccount {
  /** Its value at the balance date, cash included. */
  balance: number;
  /** What was paid in, as the statement shows it. */
  bookValue: number;
}

export interface EmployerShares {
  /** The year of the most recent purchase. */
  purchaseYear: number;
}

export interface Mortgage {
  /** Owed at the balance date. */
  balance: number;
  /** The yearly rate, compounded half-yearly, as a fraction: 0.0419 is 4.19%. */
  rate: number;
  /** Principal and interest, each payment. */
  regularPayment: number;
  paymentsPerYear: 12 | 24 | 26 | 52;
  /** The last month of the current term. */
  termEnd: YearMonth;
  amountFirstBorrowed: number;
}

const dollars = z.number().nonnegative();
const registeredAccountSchema = z.strictObject({
  balance: dollars,
  roomLeft: dollars,
});

const personSchema = z.strictObject({
  name: z.string().regex(/\S/),
  born: yearMonthSchema,
  retired: z.boolean(),
  pay: dollars,
  cppEarningsTable: z.string(),
  yearsAbroad: z.int().nonnegative(),
  rrsp: registeredAccountSchema,
  tfsa: registeredAccountSchema,
  nonRegistered: z.strictObject({ balance: dollars, bookValue: dollars }),
  employerShares: z.strictObject({ purchaseYear: z.int() }).nullable(),
});

const mortgageSchema = z.strictObject({
  balance: z.number().positive(),
  rate: z.number().positive().max(0.25),
  regularPayment: z.number().positive(),
  paymentsPerYear: z.literal([12, 24, 26, 52]),
  termEnd: yearMonthSchema,
  amountFirstBorrowed: dollars,
});

export const householdProfileSchema = z
  .strictObject({
    people: perPartner(personSchema),
    spendingWhileWorking: dollars,
    mortgage: mortgageSchema.nullable(),
    balanceDate: yearMonthSchema,
  })
  .superRefine((profile, ctx) => {
    for (const refusal of crossFieldProfileRefusals(profile))
      ctx.addIssue(refusalIssue(refusal, []));
  });
