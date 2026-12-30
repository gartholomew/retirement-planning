import { describe, expect, test } from "vitest";
import {
  bothWorking,
  exampleProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { newScenario, retirementDatesOf } from "@/engine/scenario";

describe("a scenario's retirement dates", () => {
  test("have none for someone already retired", () => {
    const profile = exampleProfileWith({
      people: { partnerA: { isRetired: true } },
    });
    const { yearByPerson } = retirementDatesOf(newScenario(profile));
    expect(yearByPerson.partnerA).toBeNull();
  });

  test("start the household's retirement in the first retirement date's year", () => {
    const scenario = newScenarioWith(exampleProfileWith(bothWorking), {
      levers: {
        people: {
          partnerA: { plannedRetirementYear: 2041 },
          partnerB: { plannedRetirementYear: 2040 },
        },
      },
    });
    const { hasRetirementStartedIn } = retirementDatesOf(scenario);
    expect(hasRetirementStartedIn(2039)).toBe(false);
    expect(hasRetirementStartedIn(2040)).toBe(true);
  });

  test("start the household's retirement by the opening year when someone is already retired", () => {
    const profile = exampleProfileWith({
      // The opening year is 2026.
      balanceDate: { year: 2026, month: 9 },
      people: { partnerA: { isRetired: false }, partnerB: { isRetired: true } },
    });
    const scenario = newScenarioWith(profile, {
      levers: { people: { partnerA: { plannedRetirementYear: 2040 } } },
    });
    expect(retirementDatesOf(scenario).hasRetirementStartedIn(2026)).toBe(true);
  });
});
