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
      people: { first: { retired: true } },
    });
    const { yearByPerson } = retirementDatesOf(newScenario(profile));
    expect(yearByPerson.first).toBeNull();
  });

  test("start the household's retirement in the first retirement date's year", () => {
    const scenario = newScenarioWith(exampleProfileWith(bothWorking), {
      levers: {
        people: {
          first: { plannedRetirementYear: 2041 },
          second: { plannedRetirementYear: 2040 },
        },
      },
    });
    const { retirementStartedIn } = retirementDatesOf(scenario);
    expect(retirementStartedIn(2039)).toBe(false);
    expect(retirementStartedIn(2040)).toBe(true);
  });

  test("start the household's retirement by the opening year when someone is already retired", () => {
    const profile = exampleProfileWith({
      // The opening year is 2026.
      balanceDate: { year: 2026, month: 9 },
      people: { first: { retired: false }, second: { retired: true } },
    });
    const scenario = newScenarioWith(profile, {
      levers: { people: { first: { plannedRetirementYear: 2040 } } },
    });
    expect(retirementDatesOf(scenario).retirementStartedIn(2026)).toBe(true);
  });
});
