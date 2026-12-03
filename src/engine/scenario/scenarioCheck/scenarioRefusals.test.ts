import { describe, expect, test } from "vitest";
import {
  bothRetired,
  exampleProfileWith,
  newScenarioWith,
  fcacExampleMortgage,
  type DeepPartial,
} from "@/engine/exampleHousehold.helpers.test";
import type { Headline, Scenario } from "@/engine/scenario/scenario";
import {
  scenarioRefusals,
  type ScenarioRefusalReason,
} from "@/engine/scenario/scenarioCheck";

const balanceDate = { year: 2026, month: 9 };

describe("a value the scenario schema refuses", () => {
  // The scenario schema wants each number finite, each year whole, retirement spending not below $0, each one-time cost
  // more than $0 and each id not blank. The balance date is in 2026, so a one-time cost in 2025 also breaks its limit.
  test.each<{
    name: string;
    facts: DeepPartial<Scenario>;
    path: (string | number)[];
    reason: ScenarioRefusalReason;
  }>([
    {
      name: "NaN for retirement spending",
      facts: { levers: { retirementSpending: Number.NaN } },
      path: ["levers", "retirementSpending"],
      reason: { kind: "notANumber" },
    },
    {
      name: "a retirement spending below $0",
      facts: { levers: { retirementSpending: -1 } },
      path: ["levers", "retirementSpending"],
      reason: { kind: "belowMinimum", minimum: 0 },
    },
    {
      name: "Infinity for a one-time cost's amount",
      facts: {
        oneTimeEvents: {
          oneTimeCosts: [
            { id: "a", year: 2030, label: "Roof", amount: Infinity },
          ],
        },
      },
      path: ["oneTimeEvents", "oneTimeCosts", 0, "amount"],
      reason: { kind: "notANumber" },
    },
    {
      name: "a one-time cost's year that isn't whole",
      facts: {
        oneTimeEvents: {
          oneTimeCosts: [
            { id: "a", year: 2025.5, label: "Roof", amount: 25_000 },
          ],
        },
      },
      path: ["oneTimeEvents", "oneTimeCosts", 0, "year"],
      reason: { kind: "notWhole" },
    },
    {
      name: "a one-time cost of $0",
      facts: {
        oneTimeEvents: {
          oneTimeCosts: [{ id: "a", year: 2030, label: "Roof", amount: 0 }],
        },
      },
      path: ["oneTimeEvents", "oneTimeCosts", 0, "amount"],
      reason: { kind: "notAboveZero" },
    },
    {
      name: "a one-time cost's blank id",
      facts: {
        oneTimeEvents: {
          oneTimeCosts: [{ id: "", year: 2025, label: "Roof", amount: 25_000 }],
        },
      },
      path: ["oneTimeEvents", "oneTimeCosts", 0, "id"],
      reason: { kind: "malformed" },
    },
  ])(
    "such as $name gives only the schema's reason",
    ({ facts, path, reason }) => {
      const profile = exampleProfileWith({ balanceDate });
      expect(
        scenarioRefusals(profile, newScenarioWith(profile, facts)),
      ).toEqual([{ path, reason }]);
    },
  );
});

describe("a value outside its limits", () => {
  test("for retirement spending is refused with its limits", () => {
    const profile = exampleProfileWith();
    const scenario = newScenarioWith(profile, {
      levers: { retirementSpending: 150_001 },
    });
    // Retirement spending's limit is the same for every household.
    expect(scenarioRefusals(profile, scenario)).toEqual([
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
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { retired: false, born: { year: 1985, month: 3 } } },
    });
    const scenario = newScenarioWith(profile, {
      levers: { people: { first: { plannedRetirementYear: null } } },
    });
    // The balance date is in 2026. Born 1985, they turn 70 in 2055.
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["levers", "people", "first", "plannedRetirementYear"],
        reason: { kind: "outsideLimits", limits: { min: 2027, max: 2055 } },
      },
    ]);
  });

  test("for the CPP start age is refused with its limits", () => {
    const profile = exampleProfileWith();
    const scenario = newScenarioWith(profile, {
      levers: { people: { first: { cppStartAge: 71 } } },
    });
    // The CPP start age's limit is the same for every household.
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["levers", "people", "first", "cppStartAge"],
        reason: { kind: "outsideLimits", limits: { min: 60, max: 70 } },
      },
    ]);
  });

  test("for inflation is refused with its limits", () => {
    const profile = exampleProfileWith();
    const scenario = newScenarioWith(profile, {
      assumptions: { inflation: 0.07 },
    });
    // Inflation's limit is the same for every household.
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["assumptions", "inflation"],
        reason: { kind: "outsideLimits", limits: { min: 0, max: 0.06 } },
      },
    ]);
  });

  test("for a death age is refused with its limits", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { born: { year: 1985, month: 3 } } },
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 121 } },
      oneTimeEvents: { equityPayout: null, oneTimeCosts: [] },
    });
    // Born 1985, they reach 41 in 2026. 120 is the oldest death age the planner offers.
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["assumptions", "deathAges", "first"],
        reason: { kind: "outsideLimits", limits: { min: 41, max: 120 } },
      },
    ]);
  });

  test("for the payout's year is refused with its limits", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: {
          born: { year: 1985, month: 3 },
          employerShares: { purchaseYear: 2023 },
        },
      },
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 95 } },
      oneTimeEvents: {
        equityPayout: { holder: "first", year: 2025, amount: 200_000 },
        oneTimeCosts: [],
      },
    });
    // The balance date is in 2026. Born 1985, they die at 95 in 2080.
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "equityPayout", "year"],
        reason: { kind: "outsideLimits", limits: { min: 2026, max: 2080 } },
      },
    ]);
  });

  test("for a prepayment's year is refused with its limits", () => {
    const profile = exampleProfileWith({
      balanceDate,
      mortgage: fcacExampleMortgage,
    });
    const scenario = newScenarioWith(profile, {
      oneTimeEvents: {
        mortgagePrepayments: [{ id: "a", year: 2026, amount: 10_000 }],
      },
    });
    // The balance date is in 2026. FCAC's example is paid off in September 2051.
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "mortgagePrepayments", 0, "year"],
        reason: { kind: "outsideLimits", limits: { min: 2027, max: 2051 } },
      },
    ]);
  });

  test("for a one-time cost's year is refused with its limits", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: { born: { year: 1985, month: 3 } },
        second: { born: { year: 1987, month: 8 } },
      },
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 95, second: 97 } },
      oneTimeEvents: {
        equityPayout: null,
        oneTimeCosts: [{ id: "a", year: 2025, label: "Roof", amount: 25_000 }],
      },
    });
    // The balance date is in 2026. The second, born 1987, dies last, at 97 in 2084.
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "oneTimeCosts", 0, "year"],
        reason: { kind: "outsideLimits", limits: { min: 2026, max: 2084 } },
      },
    ]);
  });
});

describe("limits acting together", () => {
  test("refuse a death age lowered past the holder's payout, and the payout's year, without moving the payout", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: {
          born: { year: 1985, month: 3 },
          employerShares: { purchaseYear: 2023 },
        },
      },
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 94 } },
      oneTimeEvents: {
        equityPayout: { holder: "first", year: 2080, amount: 200_000 },
        oneTimeCosts: [],
      },
    });
    // Born 1985, they're 95 in the payout's year, 2080. At 94, they die in 2079.
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["assumptions", "deathAges", "first"],
        reason: { kind: "outsideLimits", limits: { min: 95, max: 120 } },
      },
      {
        path: ["oneTimeEvents", "equityPayout", "year"],
        reason: { kind: "outsideLimits", limits: { min: 2026, max: 2079 } },
      },
    ]);
  });

  test("refuse both death ages and the cost's year when both partners die before the last one-time cost", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: { born: { year: 1985, month: 3 } },
        second: { born: { year: 1987, month: 8 } },
      },
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 95, second: 95 } },
      oneTimeEvents: {
        equityPayout: null,
        oneTimeCosts: [
          { id: "a", year: 2083, label: "Roof", amount: 25_000 },
          { id: "b", year: 2070, label: "Car", amount: 30_000 },
        ],
      },
    });
    // The first, born 1985, dies at 95 in 2080. The second, born 1987, dies at 95 in 2082. The last cost is in 2083.
    // A death age of 98 for the first, or 96 for the second, keeps someone alive in 2083.
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["assumptions", "deathAges", "first"],
        reason: { kind: "outsideLimits", limits: { min: 98, max: 120 } },
      },
      {
        path: ["assumptions", "deathAges", "second"],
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
    const profile = exampleProfileWith(bothRetired);
    const refusalsSolvingFor = (solvedFor: Headline | null) =>
      scenarioRefusals(
        profile,
        newScenarioWith(profile, { levers: { solvedFor } }),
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
    const secondWorking = exampleProfileWith({
      balanceDate,
      people: {
        first: { retired: true },
        second: { retired: false, born: { year: 1987, month: 8 } },
      },
    });
    const datingSecond = newScenarioWith(secondWorking, {
      levers: {
        solvedFor: "earliestRetirementDate",
        people: { second: { plannedRetirementYear: 2052 } },
      },
    });
    expect(scenarioRefusals(secondWorking, datingSecond)).toEqual([]);
  });
});

describe("a planned retirement year", () => {
  test("is refused for someone already retired", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: true } },
    });
    const refusalsRetiredWith = (plannedRetirementYear: number | null) =>
      scenarioRefusals(
        profile,
        newScenarioWith(profile, {
          levers: { people: { first: { plannedRetirementYear } } },
        }),
      );
    expect(refusalsRetiredWith(null)).toEqual([]);
    expect(refusalsRetiredWith(2030)).toEqual([
      {
        path: ["levers", "people", "first", "plannedRetirementYear"],
        reason: { kind: "retirementDateOnceRetired" },
      },
    ]);
  });
});

describe("an equity payout", () => {
  test("is held by someone with employer shares", () => {
    const profile = exampleProfileWith({
      people: { second: { employerShares: null } },
    });
    const scenario = newScenarioWith(profile, {
      oneTimeEvents: {
        equityPayout: { holder: "second", year: 2030, amount: 200_000 },
      },
    });
    expect(scenarioRefusals(profile, scenario)).toEqual([
      {
        path: ["oneTimeEvents", "equityPayout", "holder"],
        reason: { kind: "noEmployerShares" },
      },
    ]);
  });
});

describe("mortgage prepayments", () => {
  const profile = exampleProfileWith({
    balanceDate,
    mortgage: fcacExampleMortgage,
  });

  test("need a mortgage", () => {
    const noMortgage = exampleProfileWith({ mortgage: null });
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
        profile,
        newScenarioWith(profile, {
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
        profile,
        newScenarioWith(profile, {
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
  const profile = exampleProfileWith({
    balanceDate,
    mortgage: fcacExampleMortgage,
    people: {
      first: { born: { year: 1985, month: 3 } },
      second: { born: { year: 1987, month: 8 } },
    },
  });
  const refusalsWithIds = (prepaymentIds: string[], costIds: string[]) =>
    scenarioRefusals(
      profile,
      newScenarioWith(profile, {
        assumptions: { deathAges: { first: 95, second: 95 } },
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
