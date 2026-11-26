import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("a plain projection", () => {
  test("runs yearly from the balance date's year to the year of the last death", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: {
        first: { born: { year: 1985, month: 3 } },
        second: { born: { year: 1987, month: 8 } },
      },
    });
    const scenario = exampleScenarioWith({
      assumptions: { deathAges: { first: 95, second: 92 } },
    });
    const { years } = runScenario(profile, scenario);
    // The first dies at the end of 2080, the second at the end of 2079: 2026 to 2080 is 55 years.
    expect(years).toHaveLength(55);
    expect(years[0]).toMatchObject({ year: 2026 });
    expect(years.at(-1)).toMatchObject({ year: 2080 });
  });
});

describe("the year the money runs out", () => {
  test("is the first year a shortfall is more than the investments hold", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 100_000 },
        },
        second: {
          retired: true,
          born: { year: 1987, month: 8 },
          ...noInvestments,
        },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 60_000,
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: null },
      },
      // Both die at the end of 2029.
      assumptions: {
        investmentReturn: 0,
        inflation: 0,
        deathAges: { first: 44, second: 42 },
      },
    });
    const { years, yearMoneyRunsOut } = runScenario(profile, scenario);
    // $60,000 in 2027 leaves $40,000 for 2028's $60,000.
    expect(yearMoneyRunsOut).toBe(2028);
    expect(years[1]?.people.first.nonRegistered).toMatchObject({
      withdrawals: 40_000,
      end: 0,
    });
  });

  test("is null when the investments reach $0 only at the last death", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: {
        first: {
          retired: true,
          born: { year: 1985, month: 3 },
          ...noInvestments,
          nonRegistered: { balance: 120_000 },
        },
        second: {
          retired: true,
          born: { year: 1987, month: 8 },
          ...noInvestments,
        },
      },
    });
    const scenario = exampleScenarioWith({
      retirementSpending: 60_000,
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: null },
      },
      // Both die at the end of 2028.
      assumptions: {
        investmentReturn: 0,
        inflation: 0,
        deathAges: { first: 43, second: 41 },
      },
    });
    // $60,000 in each of 2027 and 2028.
    expect(runScenario(profile, scenario).yearMoneyRunsOut).toBeNull();
  });
});
