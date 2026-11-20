import { z } from "zod";
import { interestPerPayment, payoffMonth } from "./mortgage";

// The page's Content-Security-Policy has no unsafe-eval, so Zod mustn't compile its parsers with `new Function`.
z.config({ jitless: true });

export const yearMonthSchema = z.strictObject({
  year: z.int(),
  month: z.int().min(1).max(12),
});
export type YearMonth = z.infer<typeof yearMonthSchema>;

// A blank is stored as 0, which is what the projection counts it as.
const dollars = z.number().nonnegative();
const accountSchema = z.strictObject({ balance: dollars, roomLeft: dollars });

const personSchema = z.strictObject({
  name: z.string().regex(/\S/),
  born: yearMonthSchema,
  retired: z.boolean(),
  // Career pay, or for someone retired their part-time pay.
  pay: dollars,
  earningsRecord: z.string(),
  yearsAbroad: z.int().nonnegative(),
  rrsp: accountSchema,
  tfsa: accountSchema,
  nonRegistered: z.strictObject({ balance: dollars, bookValue: dollars }),
  employerShares: z.strictObject({ purchaseYear: z.int() }).nullable(),
});

// Rates and shares are fractions: 0.048 is 4.8%.
const mortgageSchema = z.strictObject({
  balance: z.number().positive(),
  rate: z.number().positive().max(0.25),
  payment: z.number().positive(),
  paymentsPerYear: z.literal([12, 24, 26, 52]),
  termEnd: yearMonthSchema,
  amountFirstBorrowed: dollars,
});
export type Mortgage = z.infer<typeof mortgageSchema>;

const monthsSinceYearZero = ({ year, month }: YearMonth) =>
  year * 12 + month - 1;
const ageAt = (born: YearMonth, date: YearMonth) =>
  Math.floor((monthsSinceYearZero(date) - monthsSinceYearZero(born)) / 12);

export const householdProfileSchema = z
  .strictObject({
    people: z.tuple([personSchema, personSchema]),
    workingSpending: dollars,
    mortgage: mortgageSchema.nullable(),
    balanceDate: yearMonthSchema,
  })
  .superRefine(({ people, mortgage, balanceDate }, ctx) => {
    const refuse = (path: PropertyKey[], message: string) => {
      ctx.addIssue({ code: "custom", path, message });
    };
    people.forEach((person, i) => {
      const yearsSince18 = ageAt(person.born, balanceDate) - 18;
      if (yearsSince18 < 0)
        refuse(["people", i, "born"], "Must be 18 or older");
      else if (person.yearsAbroad > yearsSince18)
        refuse(["people", i, "yearsAbroad"], `At most ${String(yearsSince18)}`);
      if ((person.employerShares?.purchaseYear ?? 0) > balanceDate.year)
        refuse(
          ["people", i, "employerShares", "purchaseYear"],
          "Can't be in the future",
        );
    });
    if (!mortgage) return;
    if (mortgage.payment <= interestPerPayment(mortgage))
      refuse(["mortgage", "payment"], "Doesn't cover a payment's interest");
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
export type HouseholdProfile = z.infer<typeof householdProfileSchema>;

// Each lever and assumption is held to the range its slider offers.
const scenarioPersonSchema = z.strictObject({
  // Ignored for someone already retired.
  retirementYear: z.int(),
  partTimeYears: z.int().min(0).max(10),
  // Today's dollars. Someone already retired is paid their profile's pay instead.
  partTimePay: dollars,
  cppStartAge: z.int().min(60).max(70),
  oasStartAge: z.int().min(65).max(70),
});

const deathAge = z.int().max(120);

const assumptionsSchema = z.strictObject({
  investmentReturn: z.number().min(0.01).max(0.09),
  inflation: z.number().min(0).max(0.06),
  wageGrowth: z.number().min(0).max(0.06),
  // A share of the couple's retirement spending.
  survivorSpending: z.number().min(0.5).max(1),
  // The share of non-registered growth taxed as interest.
  interestShare: z.number().min(0).max(1),
  deathAges: z.tuple([deathAge, deathAge]),
  renewalRate: z.number().min(0.01).max(0.1),
  // A share of the amount first borrowed.
  prepaymentPrivilege: z.number().min(0).max(0.25),
});

export const scenarioSchema = z.strictObject({
  solveFor: z.enum(["spending", "date", "none"]),
  // Today's dollars.
  retirementSpending: z.number().min(30_000).max(150_000),
  people: z.tuple([scenarioPersonSchema, scenarioPersonSchema]),
  assumptions: assumptionsSchema,
  equityPayout: z
    .strictObject({
      person: z.literal([0, 1]),
      year: z.int(),
      amount: z.number().positive(),
    })
    .nullable(),
  // Future dollars, paid on 1 January.
  prepayments: z.array(
    z.strictObject({ year: z.int(), amount: z.number().min(100) }),
  ),
  // Today's dollars.
  oneTimeCosts: z.array(
    z.strictObject({
      year: z.int(),
      label: z.string(),
      amount: z.number().positive(),
    }),
  ),
});
export type Scenario = z.infer<typeof scenarioSchema>;

interface Refusal {
  path: PropertyKey[];
  message: string;
}

/** What a scenario can't hold given its household profile. The engine never sees a scenario with any. */
export function scenarioRefusals(
  { people, mortgage, balanceDate }: HouseholdProfile,
  scenario: Scenario,
): Refusal[] {
  const refusals: Refusal[] = [];
  const refuse = (path: PropertyKey[], message: string) => {
    refusals.push({ path, message });
  };
  const { deathAges } = scenario.assumptions;
  // Deaths fall on 31 December of the year a person reaches their death age.
  const deathYears: [number, number] = [
    people[0].born.year + deathAges[0],
    people[1].born.year + deathAges[1],
  ];
  // One-time items land in the first period, which is empty when the balance date is in December.
  const firstYear =
    balanceDate.month === 12 ? balanceDate.year + 1 : balanceDate.year;
  const lastYear = Math.max(...deathYears);

  if (scenario.solveFor === "date" && people.every(({ retired }) => retired))
    refuse(["solveFor"], "No retirement date to solve for");
  for (const i of [0, 1] as const) {
    if (deathYears[i] < balanceDate.year)
      refuse(["assumptions", "deathAges", i], "Before the balance date");
    const { retirementYear } = scenario.people[i];
    const outOfRange =
      retirementYear <= balanceDate.year ||
      retirementYear > people[i].born.year + 70;
    if (!people[i].retired && outOfRange)
      refuse(
        ["people", i, "retirementYear"],
        "From the year after the balance date to the year they turn 70",
      );
  }

  const payout = scenario.equityPayout;
  if (payout) {
    if (!people[payout.person].employerShares)
      refuse(["equityPayout", "person"], "Holds no employer shares");
    if (payout.year < firstYear || payout.year > deathYears[payout.person])
      refuse(
        ["equityPayout", "year"],
        "From the first period's year to the year of their death",
      );
  }

  const lastPrepaymentYear =
    mortgage && payoffMonth(mortgage, balanceDate).year;
  scenario.prepayments.forEach(({ year }, j) => {
    if (!lastPrepaymentYear) refuse(["prepayments", j], "Needs a mortgage");
    // The first period's 1 January has passed, so prepayments start the year after the balance date.
    else if (year <= balanceDate.year || year > lastPrepaymentYear)
      refuse(
        ["prepayments", j, "year"],
        "From the year after the balance date until the mortgage ends",
      );
    if (scenario.prepayments.findIndex((other) => other.year === year) !== j)
      refuse(["prepayments", j, "year"], "One a year");
  });

  scenario.oneTimeCosts.forEach(({ year }, j) => {
    if (year < firstYear || year > lastYear)
      refuse(
        ["oneTimeCosts", j, "year"],
        "From the first period's year to the year of the last death",
      );
  });
  return refusals;
}
