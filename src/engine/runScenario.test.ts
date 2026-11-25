import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/runScenario";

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

  test("starts with the next year when the balance date is in December", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
    });
    const { years } = runScenario(profile, exampleScenarioWith({}));
    expect(years[0]).toMatchObject({ year: 2027 });
  });
});

describe("a projection year's price index", () => {
  const scenario = exampleScenarioWith({ assumptions: { inflation: 0.05 } });

  test("is 1 in the balance date's year and grows with inflation", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
    });
    const [y2026, , y2028] = runScenario(profile, scenario).years;
    expect(y2026).toMatchObject({ year: 2026, priceIndex: 1 });
    // 1.05 × 1.05
    expect(y2028?.year).toBe(2028);
    expect(y2028?.priceIndex).toBeCloseTo(1.1025, 10);
  });

  test("counts from the balance date's year when the projection starts the next year", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    expect(y2027).toMatchObject({ year: 2027, priceIndex: 1.05 });
  });
});

describe("a person's pay", () => {
  test("grows with wage growth until their retirement date, the first year without it", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: { first: { retired: false, pay: 72_000 } },
    });
    const scenario = exampleScenarioWith({
      people: { first: { plannedRetirementYear: 2028 } },
      assumptions: { wageGrowth: 0.05 },
    });
    const [y2027, y2028] = runScenario(profile, scenario).years;
    // 1.05 × $72,000
    expect(y2027?.people.first.pay).toBeCloseTo(75_600);
    expect(y2028?.people.first.pay).toBe(0);
  });

  test("is scaled to the opening year's months", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: { first: { retired: false, pay: 72_000 } },
    });
    const scenario = exampleScenarioWith({
      people: { first: { plannedRetirementYear: 2050 } },
    });
    const [y2026] = runScenario(profile, scenario).years;
    // October to December: 3/12 × $72,000
    expect(y2026?.people.first.pay).toBe(18_000);
  });

  test("is none for someone already retired, whose household profile's pay is part-time pay", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: true, pay: 20_000 } },
    });
    const scenario = exampleScenarioWith({
      people: { first: { plannedRetirementYear: null } },
    });
    const [openingYear] = runScenario(profile, scenario).years;
    expect(openingYear?.people.first.pay).toBe(0);
  });
});

describe("the household's spending", () => {
  const spendingWhileWorking = 50_000;
  const retirementSpending = 40_000;

  test("is spending while working until the first retirement date, then retirement spending", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking,
      people: { first: { retired: false }, second: { retired: false } },
    });
    const scenario = exampleScenarioWith({
      retirementSpending,
      people: {
        first: { plannedRetirementYear: 2031 },
        second: { plannedRetirementYear: 2029 },
      },
      assumptions: { inflation: 0 },
    });
    const [, y2028, y2029] = runScenario(profile, scenario).years;
    expect(y2028).toMatchObject({ year: 2028, spending: 50_000 });
    expect(y2029).toMatchObject({ year: 2029, spending: 40_000 });
  });

  test("is retirement spending from the start when someone is already retired", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking,
      people: { first: { retired: true }, second: { retired: false } },
    });
    const scenario = exampleScenarioWith({
      retirementSpending,
      people: { first: { plannedRetirementYear: null } },
      assumptions: { inflation: 0 },
    });
    const [openingYear] = runScenario(profile, scenario).years;
    // Their retirement date is past, so the first retirement date is too.
    expect(openingYear?.spending).toBe(40_000);
  });

  test("stays flat in today's dollars", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking,
      people: { first: { retired: false }, second: { retired: false } },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: 2050 },
        second: { plannedRetirementYear: 2050 },
      },
      assumptions: { inflation: 0.05 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    // 1.05 × $50,000
    expect(y2027?.spending).toBeCloseTo(52_500);
  });

  test("is scaled to the opening year's months", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      spendingWhileWorking,
      people: { first: { retired: false }, second: { retired: false } },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: 2050 },
        second: { plannedRetirementYear: 2050 },
      },
    });
    const [y2026] = runScenario(profile, scenario).years;
    // October to December: 3/12 × $50,000
    expect(y2026?.spending).toBe(12_500);
  });
});
