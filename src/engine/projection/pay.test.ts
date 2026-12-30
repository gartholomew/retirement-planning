import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/scenario";
import { runScenario } from "@/engine/projection/runScenario";

describe("a person's career pay", () => {
  test("grows with wage growth until their retirement date, the first year without it", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
      people: { partnerA: { isRetired: false, pay: 72_000 } },
    });
    const scenario = newScenarioWith(profile, {
      levers: { people: { partnerA: { plannedRetirementYear: 2028 } } },
      assumptions: { wageGrowth: 0.05 },
    });
    const [y2027, y2028] = runScenario(profile, scenario).years;
    // 1.05 × $72,000
    expect(y2027?.people.partnerA.pay).toBeCloseTo(75_600);
    expect(y2028?.people.partnerA.pay).toBe(0);
  });

  test("is scaled to the opening year's months", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: { partnerA: { isRetired: false, pay: 72_000 } },
    });
    const scenario = newScenarioWith(profile, {
      levers: { people: { partnerA: { plannedRetirementYear: 2050 } } },
    });
    const [y2026] = runScenario(profile, scenario).years;
    // October to December: 3/12 × $72,000
    expect(y2026?.people.partnerA.pay).toBe(18_000);
  });

  test("is none for someone already retired, whose household profile's pay is part-time pay", () => {
    const profile = exampleProfileWith({
      people: { partnerA: { isRetired: true, pay: 20_000 } },
    });
    const [openingYear] = runScenario(profile, newScenario(profile)).years;
    expect(openingYear?.people.partnerA.pay).toBe(0);
  });
});
