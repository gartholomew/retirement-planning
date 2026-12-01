import { interestPerPayment } from "@/engine/householdProfile/mortgage";
import {
  deathAgeToDieIn,
  maxDeathAge,
} from "@/engine/householdProfile/deathAge";
import {
  partners,
  perPartner,
  type PerPartner,
} from "@/engine/householdProfile/partners";
import {
  ageAt,
  monthsSinceYearZero,
  yearMonthSchema,
  type YearMonth,
} from "@/engine/dates";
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
  .superRefine(({ people, mortgage, balanceDate }, ctx) => {
    const refuse = (path: PropertyKey[], message: string) => {
      ctx.addIssue({ code: "custom", path, message });
    };
    for (const partner of partners) {
      const person = people[partner];
      const yearsSince18 = ageAt(person.born, balanceDate) - 18;
      if (yearsSince18 < 0)
        refuse(["people", partner, "born"], "Must be 18 or older");
      // A death age is at least the age reached in the balance date's year, so this one would leave none.
      else if (deathAgeToDieIn(person, balanceDate.year) > maxDeathAge)
        refuse(["people", partner, "born"], "Check the year");
      else if (person.yearsAbroad > yearsSince18)
        refuse(
          ["people", partner, "yearsAbroad"],
          `At most ${String(yearsSince18)}`,
        );
      // A retirement date is from the year after the balance date's to the year they turn 70.
      if (!person.retired && balanceDate.year - person.born.year >= 70)
        refuse(
          ["people", partner, "retired"],
          "Must be retired by the year they turn 70",
        );
      if ((person.employerShares?.purchaseYear ?? 0) > balanceDate.year)
        refuse(
          ["people", partner, "employerShares", "purchaseYear"],
          "Can't be in the future",
        );
    }
    if (!mortgage) return;
    if (mortgage.regularPayment <= interestPerPayment(mortgage))
      refuse(
        ["mortgage", "regularPayment"],
        "Doesn't cover a payment's interest",
      );
    const termMonths =
      monthsSinceYearZero(mortgage.termEnd) - monthsSinceYearZero(balanceDate);
    if (termMonths < 0) refuse(["mortgage", "termEnd"], "This term has ended");
    if (termMonths > 120)
      refuse(["mortgage", "termEnd"], "A term is at most 10 years");
    if (mortgage.amountFirstBorrowed < mortgage.balance)
      refuse(
        ["mortgage", "amountFirstBorrowed"],
        "Can't be less than the balance owed",
      );
  });
