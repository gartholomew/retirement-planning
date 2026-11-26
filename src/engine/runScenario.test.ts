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
