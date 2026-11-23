import { z } from "@/engine/zod";
import {
  partners,
  perPartner,
  type Partner,
  type PerPartner,
} from "@/engine/schema/partners";

/** The answer a scenario is solved for. */
export type Headline = "sustainableSpending" | "earliestRetirementDate";

/** The levers and assumptions a scenario applies to a household profile. The stored plan keeps its name. */
export interface Scenario {
  /** null for a plain projection, which has no headline. */
  headline: Headline | null;
  /** Retirement spending a year, in today's dollars. When the headline is sustainable spending, it replaces this. */
  retirementSpending: number;
  people: PerPartner<PersonLevers>;
  assumptions: Assumptions;
  /** null when there's none. A scenario has at most one. */
  equityPayout: EquityPayout | null;
  mortgagePrepayments: MortgagePrepayment[];
  oneTimeCosts: OneTimeCost[];
}

/** One person's levers. */
export interface PersonLevers {
  /** The year of the retirement date, the first without career pay. null for someone already retired. */
  plannedRetirementYear: number | null;
  /** Years of part-time work after the retirement date, or for someone already retired, after the balance date. */
  partTimeYears: number;
  /**
   * Part-time pay a year, in today's dollars. Someone already retired is paid the part-time pay in their
   * household profile instead.
   */
  partTimePay: number;
  cppStartAge: number;
  oasStartAge: number;
}

/** Rates and shares are fractions: 0.048 is 4.8%. */
export interface Assumptions {
  /** The yearly investment return, with inflation left in. */
  investmentReturn: number;
  /** Yearly inflation. */
  inflation: number;
  /** Yearly growth in average wages. */
  wageGrowth: number;
  /** Survivor spending, as a share of the couple's retirement spending. */
  survivorSpending: number;
  /** The share of each year's non-registered growth taxed that year as interest. */
  nonRegisteredInterestShare: number;
  /** Each person dies on 31 December of the year they reach this age. */
  deathAges: PerPartner<number>;
  /** The mortgage rate for every term after the current one. */
  mortgageRenewalRate: number;
  /** The most the lender lets be prepaid each year, as a share of the amount first borrowed. */
  mortgagePrepaymentPrivilege: number;
}

export interface EquityPayout {
  holder: Partner;
  year: number;
  /** Cash before tax, in today's dollars. */
  amount: number;
}

export interface MortgagePrepayment {
  year: number;
  /** Paid to the lender on 1 January, in future dollars. */
  amount: number;
}

export interface OneTimeCost {
  year: number;
  label: string;
  /** In today's dollars. */
  amount: number;
}

// Each lever and assumption is held to the range its slider offers.
const personLeversSchema = z.strictObject({
  plannedRetirementYear: z.int().nullable(),
  partTimeYears: z.int().min(0).max(10),
  partTimePay: z.number().nonnegative(),
  cppStartAge: z.int().min(60).max(70),
  oasStartAge: z.int().min(65).max(70),
});

const assumptionsSchema = z.strictObject({
  investmentReturn: z.number().min(0.01).max(0.15),
  inflation: z.number().min(0).max(0.06),
  wageGrowth: z.number().min(0).max(0.06),
  survivorSpending: z.number().min(0.5).max(1),
  nonRegisteredInterestShare: z.number().min(0).max(1),
  // No .min() or .max() here, because the minimum depends on the household.
  deathAges: perPartner(z.int()),
  mortgageRenewalRate: z.number().min(0.01).max(0.1),
  mortgagePrepaymentPrivilege: z.number().min(0).max(0.25),
});

export const scenarioSchema = z.strictObject({
  headline: z
    .enum(["sustainableSpending", "earliestRetirementDate"])
    .nullable(),
  retirementSpending: z.number().min(30_000).max(150_000),
  people: perPartner(personLeversSchema),
  assumptions: assumptionsSchema,
  equityPayout: z
    .strictObject({
      holder: z.enum(partners),
      year: z.int(),
      amount: z.number().positive(),
    })
    .nullable(),
  mortgagePrepayments: z.array(
    z.strictObject({ year: z.int(), amount: z.number().min(100) }),
  ),
  oneTimeCosts: z.array(
    z.strictObject({
      year: z.int(),
      label: z.string(),
      amount: z.number().positive(),
    }),
  ),
});
