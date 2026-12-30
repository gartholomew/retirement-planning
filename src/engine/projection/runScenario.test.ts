import { describe, expect, test } from "vitest";
import {
  bothDyingIn,
  exampleHouseholdProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("a plain projection", () => {
  test("runs yearly from the balance date's year to the year of the last death", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: { born: { year: 1985, month: 3 } },
        partnerB: { born: { year: 1987, month: 8 } },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 95, partnerB: 92 } },
    });
    const { years, lastDeathYear } = runScenario(householdProfile, scenario);
    // Partner A dies at the end of 2080, partner B at the end of 2079: 2026 to 2080 is 55 years.
    expect(years).toHaveLength(55);
    expect(years[0]).toMatchObject({ year: 2026 });
    expect(years.at(-1)).toMatchObject({ year: 2080 });
    expect(lastDeathYear).toBe(2080);
  });

  test("states the year of the last death when it has no projection years", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2026, month: 12 },
    });
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2026));
    // The opening year would be 2027, after both deaths.
    expect(runScenario(householdProfile, scenario)).toMatchObject({
      years: [],
      lastDeathYear: 2026,
    });
  });
});
