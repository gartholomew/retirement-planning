import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  newScenarioWith,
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
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 95, second: 92 } },
    });
    const { years } = runScenario(profile, scenario);
    // The first dies at the end of 2080, the second at the end of 2079: 2026 to 2080 is 55 years.
    expect(years).toHaveLength(55);
    expect(years[0]).toMatchObject({ year: 2026 });
    expect(years.at(-1)).toMatchObject({ year: 2080 });
  });
});
