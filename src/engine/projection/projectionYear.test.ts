import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/newScenario";
import { runScenario } from "@/engine/projection/runScenario";

describe("the opening year", () => {
  test("is the next year when the balance date is in December", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
    });
    const { years } = runScenario(profile, newScenario(profile));
    expect(years[0]).toMatchObject({ year: 2027 });
  });
});

describe("a projection year's price index", () => {
  test("is 1 in the balance date's year and grows with inflation", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { inflation: 0.05 },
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
    const scenario = newScenarioWith(profile, {
      assumptions: { inflation: 0.05 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    expect(y2027).toMatchObject({ year: 2027, priceIndex: 1.05 });
  });
});
