import { describe, expect, test } from "vitest";
import {
  bothWorking,
  exampleHouseholdProfileWith,
  fcacExampleMortgage,
  newScenarioWith,
  withFacts,
} from "@/engine/exampleHousehold.helpers.test";
import type { HouseholdProfile } from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario/scenario";
import {
  scenarioInsideLimits,
  scenarioRefusals,
  type KnockOnChange,
} from "@/engine/scenario/scenarioCheck";

const september2026 = { year: 2026, month: 9 };
// Born in 1985, partner A turns 65 in 2050 and 70 in 2055.
const working = exampleHouseholdProfileWith(bothWorking, {
  people: { partnerA: { born: { year: 1985, month: 3 }, pay: 72_000 } },
  balanceDate: september2026,
});
const householdProfileWithPartnerARetired = withFacts(working, {
  people: { partnerA: { isRetired: true } },
});
const holdingShares = withFacts(working, {
  people: { partnerA: { employerShares: { purchaseYear: 2023 } } },
});
const mortgaged = withFacts(working, { mortgage: fcacExampleMortgage });
// Balances updated in September 2026 make 2027 the earliest prepayment year allowed.
// At 2.5%, 12 monthly payments of $1,000 leave some of $12,000 owing, so the last is the 13th, in October 2027.
// A mortgage paid off in 2027 makes 2027 the last prepayment year allowed too.
const nearlyPaidOff = withFacts(mortgaged, {
  mortgage: {
    balance: 12_000,
    rate: 0.025,
    regularPayment: 1_000,
    paymentsPerYear: 12,
  },
});
const prepaymentAmount = 5_000;
/** A new scenario with a prepayment in each of these years, each with its index as its id. */
const scenarioPrepayingIn = (...years: number[]) =>
  newScenarioWith(mortgaged, {
    oneTimeEvents: {
      mortgagePrepayments: years.map((year, i) => ({
        id: String(i),
        year,
        amount: prepaymentAmount,
      })),
    },
  });

/** A scenario saved for one household profile, brought inside the limits of another. */
interface TestCase {
  name: string;
  householdProfile: HouseholdProfile;
  scenario: Scenario;
  expectedKnockOnChanges: KnockOnChange[];
}

const cases: TestCase[] = [
  {
    name: "changes a newly retired person's retirement date to none",
    householdProfile: householdProfileWithPartnerARetired,
    scenario: newScenarioWith(working, {
      levers: { people: { partnerA: { plannedRetirementYear: 2040 } } },
    }),
    expectedKnockOnChanges: [
      {
        path: ["levers", "people", "partnerA", "plannedRetirementYear"],
        from: 2040,
        to: null,
      },
    ],
  },
  {
    name: "changes the headline solved for to sustainable spending once no one is working",
    householdProfile: withFacts(householdProfileWithPartnerARetired, {
      people: { partnerB: { isRetired: true } },
    }),
    scenario: newScenarioWith(
      withFacts(working, { people: { partnerB: { isRetired: true } } }),
      {
        levers: {
          solvedFor: "earliestRetirementDate",
          people: { partnerA: { plannedRetirementYear: 2040 } },
        },
      },
    ),
    expectedKnockOnChanges: [
      {
        path: ["levers", "solvedFor"],
        from: "earliestRetirementDate",
        to: "sustainableSpending",
      },
      {
        path: ["levers", "people", "partnerA", "plannedRetirementYear"],
        from: 2040,
        to: null,
      },
    ],
  },
  {
    name: "changes the retirement date of someone working again from none to the year they turn 65",
    householdProfile: working,
    scenario: newScenarioWith(householdProfileWithPartnerARetired, {
      levers: { people: { partnerA: { plannedRetirementYear: null } } },
    }),
    expectedKnockOnChanges: [
      {
        path: ["levers", "people", "partnerA", "plannedRetirementYear"],
        from: null,
        to: 2050,
      },
    ],
  },
  {
    // Born in 1984 instead, partner A turns 70 in 2054.
    name: "changes a retirement date after the year the person turns 70 to that year",
    householdProfile: withFacts(working, {
      people: { partnerA: { born: { year: 1984, month: 3 } } },
    }),
    scenario: newScenarioWith(working, {
      levers: { people: { partnerA: { plannedRetirementYear: 2055 } } },
    }),
    expectedKnockOnChanges: [
      {
        path: ["levers", "people", "partnerA", "plannedRetirementYear"],
        from: 2055,
        to: 2054,
      },
    ],
  },
  {
    // Part-time pay is never more than career pay.
    name: "changes part-time pay above career pay to career pay",
    householdProfile: withFacts(working, {
      people: { partnerA: { pay: 50_000 } },
    }),
    scenario: newScenarioWith(working, {
      levers: {
        people: { partnerA: { partTimeYears: 2, partTimePay: 60_000 } },
      },
    }),
    expectedKnockOnChanges: [
      {
        path: ["levers", "people", "partnerA", "partTimePay"],
        from: 60_000,
        to: 50_000,
      },
    ],
  },
  {
    // Every household's retirement spending is from $30,000 to $150,000.
    name: "changes retirement spending below $30,000 to $30,000",
    householdProfile: working,
    scenario: newScenarioWith(working, {
      levers: { retirementSpending: 20_000 },
    }),
    expectedKnockOnChanges: [
      { path: ["levers", "retirementSpending"], from: 20_000, to: 30_000 },
    ],
  },
  {
    // CPP starts from 60 to 70.
    name: "changes a CPP start age below 60 to 60",
    householdProfile: working,
    scenario: newScenarioWith(working, {
      levers: { people: { partnerA: { cppStartAge: 59 } } },
    }),
    expectedKnockOnChanges: [
      {
        path: ["levers", "people", "partnerA", "cppStartAge"],
        from: 59,
        to: 60,
      },
    ],
  },
  {
    // Born in 1985, partner A reaches 42 in 2027.
    name: "changes a death age below the age reached in the balance date's year to that age",
    householdProfile: withFacts(working, {
      balanceDate: { year: 2027, month: 1 },
    }),
    scenario: newScenarioWith(working, {
      assumptions: { deathAges: { partnerA: 41 } },
    }),
    expectedKnockOnChanges: [
      { path: ["assumptions", "deathAges", "partnerA"], from: 41, to: 42 },
    ],
  },
  {
    // With a mortgage, the renewal rate is from 1% to 10%. Without one, it has no limit.
    name: "changes a renewal rate below 1% to 1% once there's a mortgage",
    householdProfile: withFacts(working, { mortgage: fcacExampleMortgage }),
    scenario: newScenarioWith(withFacts(working, { mortgage: null }), {
      assumptions: { mortgageRenewalRate: 0 },
    }),
    expectedKnockOnChanges: [
      { path: ["assumptions", "mortgageRenewalRate"], from: 0, to: 0.01 },
    ],
  },
  {
    // In January 2027 the payout and one-time costs start in the opening year, 2027.
    // In January 2027 prepayments start in 2028, the year after the balance date's.
    // FCAC's example is paid off in September 2051, so a 2028 prepayment is inside its limits.
    name: "drops one-time events dated before their new earliest year",
    householdProfile: withFacts(holdingShares, {
      mortgage: fcacExampleMortgage,
      balanceDate: { year: 2027, month: 1 },
    }),
    scenario: newScenarioWith(
      withFacts(holdingShares, { mortgage: fcacExampleMortgage }),
      {
        oneTimeEvents: {
          equityPayout: { holder: "partnerA", year: 2026, amount: 50_000 },
          mortgagePrepayments: [
            { id: "a", year: 2027, amount: prepaymentAmount },
            { id: "b", year: 2028, amount: prepaymentAmount },
          ],
          oneTimeCosts: [
            { id: "a", year: 2026, label: "Roof", amount: 20_000 },
            { id: "b", year: 2027, label: "Car", amount: 30_000 },
          ],
        },
      },
    ),
    expectedKnockOnChanges: [
      {
        path: ["oneTimeEvents", "equityPayout"],
        dropped: { holder: "partnerA", year: 2026, amount: 50_000 },
      },
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 0],
        dropped: { id: "a", year: 2027, amount: prepaymentAmount },
      },
      {
        path: ["oneTimeEvents", "oneTimeCosts", 0],
        dropped: { id: "a", year: 2026, label: "Roof", amount: 20_000 },
      },
    ],
  },
  {
    // Prepayments need a mortgage.
    name: "drops the saved prepayments once there's no mortgage",
    householdProfile: withFacts(working, { mortgage: null }),
    scenario: scenarioPrepayingIn(2027, 2030),
    expectedKnockOnChanges: [
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 0],
        dropped: { id: "0", year: 2027, amount: prepaymentAmount },
      },
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 1],
        dropped: { id: "1", year: 2030, amount: prepaymentAmount },
      },
    ],
  },
  {
    name: "drops a payout whose holder no longer holds employer shares",
    householdProfile: withFacts(holdingShares, {
      people: { partnerA: { employerShares: null } },
    }),
    scenario: newScenarioWith(holdingShares, {
      oneTimeEvents: {
        equityPayout: { holder: "partnerA", year: 2030, amount: 50_000 },
      },
    }),
    expectedKnockOnChanges: [
      {
        path: ["oneTimeEvents", "equityPayout"],
        dropped: { holder: "partnerA", year: 2030, amount: 50_000 },
      },
    ],
  },
  {
    // Born in 1985 and 1987, dying at 95 and 97, partner A dies in 2080 and partner B in 2084, the last death.
    // Born in 1984 and 1986, dying at the same ages, they die in 2079 and 2083.
    // The death ages stay, though the payout and the cost would have them alive.
    name: "changes a one-time event's year after a new death year to that year",
    householdProfile: withFacts(holdingShares, {
      people: {
        partnerA: { born: { year: 1984, month: 3 } },
        partnerB: { born: { year: 1986, month: 8 } },
      },
    }),
    scenario: newScenarioWith(
      withFacts(holdingShares, {
        people: { partnerB: { born: { year: 1987, month: 8 } } },
      }),
      {
        assumptions: { deathAges: { partnerA: 95, partnerB: 97 } },
        oneTimeEvents: {
          equityPayout: { holder: "partnerA", year: 2080, amount: 50_000 },
          oneTimeCosts: [
            { id: "a", year: 2084, label: "Care", amount: 40_000 },
          ],
        },
      },
    ),
    expectedKnockOnChanges: [
      { path: ["oneTimeEvents", "equityPayout", "year"], from: 2080, to: 2079 },
      {
        path: ["oneTimeEvents", "oneTimeCosts", 0, "year"],
        from: 2084,
        to: 2083,
      },
    ],
  },
  {
    name: "drops a prepayment whose year changes to one an earlier prepayment changed to",
    householdProfile: nearlyPaidOff,
    scenario: scenarioPrepayingIn(2028, 2029),
    expectedKnockOnChanges: [
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 0, "year"],
        from: 2028,
        to: 2027,
      },
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 1],
        dropped: { id: "1", year: 2029, amount: prepaymentAmount },
      },
    ],
  },
  {
    name: "drops a prepayment whose year changes to one another prepayment is already in",
    householdProfile: nearlyPaidOff,
    scenario: scenarioPrepayingIn(2029, 2027),
    expectedKnockOnChanges: [
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 0],
        dropped: { id: "0", year: 2029, amount: prepaymentAmount },
      },
    ],
  },
  {
    // At 2.5%, 24 monthly payments of $1,000 leave some of $24,000 owing, so the last is the 25th, in October 2028.
    name: "changes a prepayment's year to the mortgage's last when an earlier prepayment is in a year before it",
    householdProfile: withFacts(nearlyPaidOff, {
      mortgage: { balance: 24_000 },
    }),
    scenario: scenarioPrepayingIn(2027, 2030),
    expectedKnockOnChanges: [
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 1, "year"],
        from: 2030,
        to: 2028,
      },
    ],
  },
  {
    // At 2.5%, 2 monthly payments of $1,000 pay off $1,500 in November 2026.
    name: "drops the saved prepayments once the mortgage is paid off in the balance date's year",
    householdProfile: withFacts(nearlyPaidOff, {
      mortgage: { balance: 1_500 },
    }),
    scenario: scenarioPrepayingIn(2027),
    expectedKnockOnChanges: [
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 0],
        dropped: { id: "0", year: 2027, amount: prepaymentAmount },
      },
    ],
  },
];

describe("bringing a scenario inside its scenario limits", () => {
  test.each(cases)(
    "$name",
    ({ householdProfile, scenario, expectedKnockOnChanges }) => {
      expect(
        scenarioInsideLimits(householdProfile, scenario).knockOnChanges,
      ).toEqual(expectedKnockOnChanges);
    },
  );

  test("leaves no refusals", () => {
    for (const { name, householdProfile, scenario } of cases)
      expect(
        scenarioRefusals(
          householdProfile,
          scenarioInsideLimits(householdProfile, scenario).scenario,
        ),
        name,
      ).toEqual([]);
  });
});
