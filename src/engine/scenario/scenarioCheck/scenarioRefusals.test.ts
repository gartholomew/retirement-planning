import { describe, expect, test } from "vitest";
import {
  bothRetired,
  exampleHouseholdProfileWith,
  newScenarioWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import type { Headline } from "@/engine/scenario/scenario";
import { scenarioRefusals } from "@/engine/scenario/scenarioCheck";

const balanceDate = { year: 2026, month: 9 };

describe("a value the scenario schema refuses", () => {
  test("leaves the limits unchecked", () => {
    const householdProfile = exampleHouseholdProfileWith({ balanceDate });
    const scenario = newScenarioWith(householdProfile, {
      oneTimeEvents: {
        oneTimeCosts: [{ id: "", year: 2025, label: "Roof", amount: 25_000 }],
      },
    });
    // The scenario schema wants each id not blank. The balance date is in 2026, so a one-time cost in 2025 also breaks
    // its limit.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "oneTimeCosts", 0, "id"],
        reason: { kind: "malformed" },
      },
    ]);
  });
});

describe("a value outside its limits", () => {
  test("for retirement spending is refused with its limits", () => {
    const householdProfile = exampleHouseholdProfileWith();
    const scenario = newScenarioWith(householdProfile, {
      levers: { retirementSpending: 150_001 },
    });
    // Retirement spending's limit is the same for every household.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["levers", "retirementSpending"],
        reason: {
          kind: "outsideLimits",
          limits: { min: 30_000, max: 150_000 },
        },
      },
    ]);
  });

  test("for a working person's missing retirement year is refused with its limits", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people: {
        partnerA: { isRetired: false, born: { year: 1985, month: 3 } },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      levers: { people: { partnerA: { plannedRetirementYear: null } } },
    });
    // The balance date is in 2026. Born 1985, they turn 70 in 2055.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["levers", "people", "partnerA", "plannedRetirementYear"],
        reason: { kind: "outsideLimits", limits: { min: 2027, max: 2055 } },
      },
    ]);
  });

  test("for the CPP start age is refused with its limits", () => {
    const householdProfile = exampleHouseholdProfileWith();
    const scenario = newScenarioWith(householdProfile, {
      levers: { people: { partnerA: { cppStartAge: 71 } } },
    });
    // The CPP start age's limit is the same for every household.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["levers", "people", "partnerA", "cppStartAge"],
        reason: { kind: "outsideLimits", limits: { min: 60, max: 70 } },
      },
    ]);
  });

  test("for inflation is refused with its limits", () => {
    const householdProfile = exampleHouseholdProfileWith();
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { inflation: 0.07 },
    });
    // Inflation's limit is the same for every household.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["assumptions", "inflation"],
        reason: { kind: "outsideLimits", limits: { min: 0, max: 0.06 } },
      },
    ]);
  });

  test("for a death age is refused with its limits", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people: { partnerA: { born: { year: 1985, month: 3 } } },
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 121 } },
      oneTimeEvents: { equityPayout: null, oneTimeCosts: [] },
    });
    // Born 1985, they reach 41 in 2026. 120 is the oldest death age the planner offers.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["assumptions", "deathAges", "partnerA"],
        reason: { kind: "outsideLimits", limits: { min: 41, max: 120 } },
      },
    ]);
  });

  test("for the payout's year is refused with its limits", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people: {
        partnerA: {
          born: { year: 1985, month: 3 },
          employerShares: { purchaseYear: 2023 },
        },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 95 } },
      oneTimeEvents: {
        equityPayout: { holder: "partnerA", year: 2025, amount: 200_000 },
        oneTimeCosts: [],
      },
    });
    // The balance date is in 2026. Born 1985, they die at 95 in 2080.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "equityPayout", "year"],
        reason: { kind: "outsideLimits", limits: { min: 2026, max: 2080 } },
      },
    ]);
  });

  test("for a prepayment's year is refused with its limits", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      mortgage: fcacExampleMortgage,
    });
    const scenario = newScenarioWith(householdProfile, {
      oneTimeEvents: {
        mortgagePrepayments: [{ id: "a", year: 2026, amount: 10_000 }],
      },
    });
    // The balance date is in 2026. FCAC's example is paid off in September 2051.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 0, "year"],
        reason: { kind: "outsideLimits", limits: { min: 2027, max: 2051 } },
      },
    ]);
  });

  test("for a one-time cost's year is refused with its limits", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people: {
        partnerA: { born: { year: 1985, month: 3 } },
        partnerB: { born: { year: 1987, month: 8 } },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 95, partnerB: 97 } },
      oneTimeEvents: {
        equityPayout: null,
        oneTimeCosts: [{ id: "a", year: 2025, label: "Roof", amount: 25_000 }],
      },
    });
    // The balance date is in 2026. Partner B, born 1987, dies last, at 97 in 2084.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "oneTimeCosts", 0, "year"],
        reason: { kind: "outsideLimits", limits: { min: 2026, max: 2084 } },
      },
    ]);
  });
});

describe("limits acting together", () => {
  test("refuse a death age lowered past the holder's payout, and the payout's year, without moving the payout", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people: {
        partnerA: {
          born: { year: 1985, month: 3 },
          employerShares: { purchaseYear: 2023 },
        },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 94 } },
      oneTimeEvents: {
        equityPayout: { holder: "partnerA", year: 2080, amount: 200_000 },
        oneTimeCosts: [],
      },
    });
    // Born 1985, they're 95 in the payout's year, 2080. At 94, they die in 2079.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["assumptions", "deathAges", "partnerA"],
        reason: { kind: "outsideLimits", limits: { min: 95, max: 120 } },
      },
      {
        path: ["oneTimeEvents", "equityPayout", "year"],
        reason: { kind: "outsideLimits", limits: { min: 2026, max: 2079 } },
      },
    ]);
  });

  test("refuse both death ages and the cost's year when both partners die before the last one-time cost", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people: {
        partnerA: { born: { year: 1985, month: 3 } },
        partnerB: { born: { year: 1987, month: 8 } },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 95, partnerB: 95 } },
      oneTimeEvents: {
        equityPayout: null,
        oneTimeCosts: [
          { id: "a", year: 2083, label: "Roof", amount: 25_000 },
          { id: "b", year: 2070, label: "Car", amount: 30_000 },
        ],
      },
    });
    // Partner A, born 1985, dies at 95 in 2080. Partner B, born 1987, dies at 95 in 2082. The last cost is in 2083.
    // A death age of 98 for partner A, or 96 for partner B, keeps someone alive in 2083.
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["assumptions", "deathAges", "partnerA"],
        reason: { kind: "outsideLimits", limits: { min: 98, max: 120 } },
      },
      {
        path: ["assumptions", "deathAges", "partnerB"],
        reason: { kind: "outsideLimits", limits: { min: 96, max: 120 } },
      },
      {
        path: ["oneTimeEvents", "oneTimeCosts", 0, "year"],
        reason: { kind: "outsideLimits", limits: { min: 2026, max: 2082 } },
      },
    ]);
  });
});

describe("the headline solved for", () => {
  test("isn't the earliest retirement date when both are retired", () => {
    const householdProfile = exampleHouseholdProfileWith(bothRetired);
    const refusalsSolvingFor = (solvedFor: Headline | null) =>
      scenarioRefusals(
        householdProfile,
        newScenarioWith(householdProfile, { levers: { solvedFor } }),
      );
    expect(refusalsSolvingFor("sustainableSpending")).toEqual([]);
    expect(refusalsSolvingFor(null)).toEqual([]);
    expect(refusalsSolvingFor("earliestRetirementDate")).toEqual([
      {
        path: ["levers", "solvedFor"],
        reason: { kind: "noRetirementDateToSolveFor" },
      },
    ]);
  });

  test("can be the earliest retirement date when one is still working", () => {
    const householdProfileWithPartnerBWorking = exampleHouseholdProfileWith({
      balanceDate,
      people: {
        partnerA: { isRetired: true },
        partnerB: { isRetired: false, born: { year: 1987, month: 8 } },
      },
    });
    const datingPartnerB = newScenarioWith(
      householdProfileWithPartnerBWorking,
      {
        levers: {
          solvedFor: "earliestRetirementDate",
          people: { partnerB: { plannedRetirementYear: 2052 } },
        },
      },
    );
    expect(
      scenarioRefusals(householdProfileWithPartnerBWorking, datingPartnerB),
    ).toEqual([]);
  });
});

describe("a planned retirement year", () => {
  test("is refused for someone already retired", () => {
    const householdProfile = exampleHouseholdProfileWith({
      people: { partnerA: { isRetired: true } },
    });
    const refusalsRetiredWith = (plannedRetirementYear: number | null) =>
      scenarioRefusals(
        householdProfile,
        newScenarioWith(householdProfile, {
          levers: { people: { partnerA: { plannedRetirementYear } } },
        }),
      );
    expect(refusalsRetiredWith(null)).toEqual([]);
    expect(refusalsRetiredWith(2030)).toEqual([
      {
        path: ["levers", "people", "partnerA", "plannedRetirementYear"],
        reason: { kind: "retirementDateOnceRetired" },
      },
    ]);
  });
});

describe("an equity payout", () => {
  test("is held by someone with employer shares", () => {
    const householdProfile = exampleHouseholdProfileWith({
      people: { partnerB: { employerShares: null } },
    });
    const scenario = newScenarioWith(householdProfile, {
      oneTimeEvents: {
        equityPayout: { holder: "partnerB", year: 2030, amount: 200_000 },
      },
    });
    expect(scenarioRefusals(householdProfile, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "equityPayout", "holder"],
        reason: { kind: "noEmployerShares" },
      },
    ]);
  });
});

describe("mortgage prepayments", () => {
  const householdProfile = exampleHouseholdProfileWith({
    balanceDate,
    mortgage: fcacExampleMortgage,
  });

  test("need a mortgage", () => {
    const noMortgage = exampleHouseholdProfileWith({ mortgage: null });
    const scenario = newScenarioWith(noMortgage, {
      oneTimeEvents: {
        mortgagePrepayments: [{ id: "a", year: 2027, amount: 10_000 }],
      },
    });
    expect(scenarioRefusals(noMortgage, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "mortgagePrepayments"],
        reason: { kind: "noMortgage" },
      },
    ]);
  });

  test("come one a year", () => {
    const refusalsPrepayingIn = (...years: number[]) =>
      scenarioRefusals(
        householdProfile,
        newScenarioWith(householdProfile, {
          oneTimeEvents: {
            mortgagePrepayments: years.map((year, i) => ({
              id: String(i),
              year,
              amount: 10_000,
            })),
          },
        }),
      );
    expect(refusalsPrepayingIn(2027, 2028)).toEqual([]);
    expect(refusalsPrepayingIn(2028, 2028)).toEqual([
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 1, "year"],
        reason: { kind: "secondPrepaymentInAYear" },
      },
    ]);
  });

  test("are at least $100 each", () => {
    // The smallest prepayment TD takes, 2026: https://stories.td.com/ca/en/article/mortgage-renewal-101
    const refusalsPrepaying = (amount: number) =>
      scenarioRefusals(
        householdProfile,
        newScenarioWith(householdProfile, {
          oneTimeEvents: {
            mortgagePrepayments: [{ id: "a", year: 2027, amount }],
          },
        }),
      );
    expect(refusalsPrepaying(100)).toEqual([]);
    expect(refusalsPrepaying(99.99)).toEqual([
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 0, "amount"],
        reason: { kind: "belowMinimum", minimum: 100 },
      },
    ]);
  });
});

describe("a prepayment's or one-time cost's id", () => {
  // The balance date is in 2026 and FCAC's example is paid off in 2051, so prepayments from 2030 are inside their limits.
  // Born in 1985 and 1987 and dying at 95, the two die in 2080 and 2082, so a cost in 2030 is inside its limits.
  const householdProfile = exampleHouseholdProfileWith({
    balanceDate,
    mortgage: fcacExampleMortgage,
    people: {
      partnerA: { born: { year: 1985, month: 3 } },
      partnerB: { born: { year: 1987, month: 8 } },
    },
  });
  const refusalsWithIds = (prepaymentIds: string[], costIds: string[]) =>
    scenarioRefusals(
      householdProfile,
      newScenarioWith(householdProfile, {
        assumptions: { deathAges: { partnerA: 95, partnerB: 95 } },
        oneTimeEvents: {
          mortgagePrepayments: prepaymentIds.map((id, i) => ({
            id,
            year: 2030 + i,
            amount: 10_000,
          })),
          oneTimeCosts: costIds.map((id) => ({
            id,
            year: 2030,
            label: "Roof",
            amount: 25_000,
          })),
        },
      }),
    );

  test("is refused when an earlier one in its list has it", () => {
    expect(refusalsWithIds(["a", "a"], ["b", "c", "b"])).toEqual([
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 1, "id"],
        reason: { kind: "repeatedId" },
      },
      {
        path: ["oneTimeEvents", "oneTimeCosts", 2, "id"],
        reason: { kind: "repeatedId" },
      },
    ]);
  });

  test("can be the id of one in the other list", () => {
    expect(refusalsWithIds(["a"], ["a"])).toEqual([]);
  });
});
