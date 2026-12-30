import { z } from "@/engine/zod";
import {
  partnerKeys,
  perPartnerSchema,
  type PartnerKey,
  type PerPartner,
} from "@/engine/householdProfile";

/** The answer a scenario is solved for. */
export type Headline = "sustainableSpending" | "earliestRetirementDate";

/** The levers, assumptions and one-time events a scenario applies to a household profile. The stored plan keeps its name. */
export interface Scenario {
  levers: Levers;
  assumptions: Assumptions;
  oneTimeEvents: OneTimeEvents;
}

export interface Levers {
  /** The headline the scenario is solved for. null for a plain projection, which has no headline. */
  solvedFor: Headline | null;
  /** Retirement spending a year, in today's dollars. Solving for sustainable spending replaces this. */
  retirementSpending: number;
  people: PerPartner<PersonLevers>;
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

export interface OneTimeEvents {
  /** null when there's none. A scenario has at most one. */
  equityPayout: EquityPayout | null;
  mortgagePrepayments: MortgagePrepayment[];
  oneTimeCosts: OneTimeCost[];
}

export interface EquityPayout {
  holder: PartnerKey;
  year: number;
  /** Cash before tax, in today's dollars. */
  amount: number;
}

export interface MortgagePrepayment {
  /** Unique among the scenario's prepayments. */
  id: string;
  year: number;
  /** Paid to the lender on 1 January, in future dollars. */
  amount: number;
}

export interface OneTimeCost {
  /** Unique among the scenario's one-time costs. */
  id: string;
  year: number;
  label: string;
  /** In today's dollars. */
  amount: number;
}

export type OneTimeEvent = EquityPayout | MortgagePrepayment | OneTimeCost;

// Only what each value's type requires. Every limit is in the scenario limits, outside the stored shape, so a limit can
// change without a schema version.
const personLeversSchema = z.strictObject({
  plannedRetirementYear: z.int().nullable(),
  partTimeYears: z.int().nonnegative(),
  partTimePay: z.number().nonnegative(),
  cppStartAge: z.int().nonnegative(),
  oasStartAge: z.int().nonnegative(),
});

const leversSchema = z.strictObject({
  solvedFor: z
    .enum(["sustainableSpending", "earliestRetirementDate"])
    .nullable(),
  retirementSpending: z.number().nonnegative(),
  people: perPartnerSchema(personLeversSchema),
});

// A return, inflation or wage growth can be negative.
const assumptionsSchema = z.strictObject({
  investmentReturn: z.number(),
  inflation: z.number(),
  wageGrowth: z.number(),
  survivorSpending: z.number().nonnegative(),
  nonRegisteredInterestShare: z.number().nonnegative(),
  deathAges: perPartnerSchema(z.int().nonnegative()),
  mortgageRenewalRate: z.number().nonnegative(),
  mortgagePrepaymentPrivilege: z.number().nonnegative(),
});

const oneTimeEventsSchema = z.strictObject({
  equityPayout: z
    .strictObject({
      holder: z.enum(partnerKeys),
      year: z.int(),
      amount: z.number().positive(),
    })
    .nullable(),
  mortgagePrepayments: z.array(
    z.strictObject({
      id: z.string().min(1),
      year: z.int(),
      amount: z.number().positive(),
    }),
  ),
  oneTimeCosts: z.array(
    z.strictObject({
      id: z.string().min(1),
      year: z.int(),
      label: z.string(),
      amount: z.number().positive(),
    }),
  ),
});

export const scenarioSchema = z.strictObject({
  levers: leversSchema,
  assumptions: assumptionsSchema,
  oneTimeEvents: oneTimeEventsSchema,
});
