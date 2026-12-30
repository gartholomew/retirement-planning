import { describe, expect, test } from "vitest";
import {
  exampleHouseholdProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/scenario";
import { runScenario } from "@/engine/projection/runScenario";

describe("the opening year", () => {
  test("is the next year when the balance date is in December", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2026, month: 12 },
    });
    const { years } = runScenario(
      householdProfile,
      newScenario(householdProfile),
    );
    expect(years[0]).toMatchObject({ year: 2027 });
  });
});

describe("a projection year's price index", () => {
  test("is 1 in the balance date's year and grows with inflation", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2026, month: 9 },
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { inflation: 0.05 },
    });
    const [y2026, , y2028] = runScenario(householdProfile, scenario).years;
    expect(y2026).toMatchObject({ year: 2026, priceIndex: 1 });
    // 1.05 × 1.05
    expect(y2028?.year).toBe(2028);
    expect(y2028?.priceIndex).toBeCloseTo(1.1025, 10);
  });

  test("counts from the balance date's year when the projection starts the next year", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2026, month: 12 },
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { inflation: 0.05 },
    });
    const [y2027] = runScenario(householdProfile, scenario).years;
    expect(y2027).toMatchObject({ year: 2027, priceIndex: 1.05 });
  });
});
