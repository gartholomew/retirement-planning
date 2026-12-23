import { describe, expect, expectTypeOf, test } from "vitest";
import {
  exampleProfileWith,
  fcacExampleMortgage,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import type { HouseholdProfile } from "@/engine/householdProfile";
import {
  newScenario,
  scenarioField,
  type ScenarioFieldPath,
} from "@/engine/scenario";

const balanceDate = { year: 2026, month: 9 };

describe("a scenario field", () => {
  const profile = exampleProfileWith({
    balanceDate,
    people: {
      first: { retired: false, born: { year: 1985, month: 3 } },
      second: { retired: false, born: { year: 1987, month: 8 } },
    },
  });
  const savedScenarioWithSecondRetiringIn = (second: number) => ({
    id: "a",
    name: "Retire early",
    ...newScenarioWith(profile, {
      levers: {
        people: {
          first: { plannedRetirementYear: 2045 },
          second: { plannedRetirementYear: second },
        },
      },
    }),
  });
  const secondRetirementDateField = scenarioField(
    profile,
    savedScenarioWithSecondRetiringIn(2050),
    "levers.people.second.plannedRetirementYear",
  );

  test("has the limits and value at its path", () => {
    // The balance date is in 2026. Born 1987, the second turns 70 in 2057.
    expect(secondRetirementDateField).toMatchObject({
      limits: { min: 2027, max: 2057 },
      value: 2050,
    });
  });

  test("changes only its own value in a saved scenario", () => {
    expect(secondRetirementDateField?.scenarioWith(2040)).toEqual(
      savedScenarioWithSecondRetiringIn(2040),
    );
  });

  test("is none when it doesn't apply, such as the renewal rate without a mortgage", () => {
    const renewalRateFieldWith = (mortgage: HouseholdProfile["mortgage"]) => {
      const profile = exampleProfileWith({ mortgage });
      return scenarioField(
        profile,
        newScenario(profile),
        "assumptions.mortgageRenewalRate",
      );
    };
    expect(renewalRateFieldWith(null)).toBeNull();
    expect(renewalRateFieldWith(fcacExampleMortgage)).not.toBeNull();
  });
});

describe("a scenario field's path", () => {
  test("leads only to a value with limits", () => {
    expectTypeOf<"assumptions.inflation">().toExtend<ScenarioFieldPath>();
    expectTypeOf<"assumptions.inflaton">().not.toExtend<ScenarioFieldPath>();
    // The headline solved for has no lowest or highest value.
    expectTypeOf<"levers.solvedFor">().not.toExtend<ScenarioFieldPath>();
  });
});

describe("a scenario field's refusal", () => {
  test("is the field's own when the change also refuses a value before it", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: { born: { year: 1985, month: 3 } },
        second: { born: { year: 1987, month: 8 } },
      },
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 95, second: 97 } },
      oneTimeEvents: {
        equityPayout: null,
        oneTimeCosts: [{ id: "a", year: 2083, label: "Roof", amount: 25_000 }],
      },
    });
    // The first, born 1985, dies at 95 in 2080, before the cost in 2083. The second, born 1987, is 96 that year, so at
    // 95 no one is alive in it, and the first person's death age is refused too.
    expect(
      scenarioField(
        profile,
        scenario,
        "assumptions.deathAges.second",
      )?.refusalOf(95),
    ).toEqual({
      path: ["assumptions", "deathAges", "second"],
      reason: { kind: "outsideLimits", limits: { min: 96, max: 120 } },
    });
  });

  test("is another value's when the field has none, so the change never counts as taken", () => {
    const profile = exampleProfileWith();
    const scenario = newScenarioWith(profile, {
      assumptions: { inflation: 0.07 },
    });
    // The limits on retirement spending and inflation are the same for every household. $60,000 is inside its own.
    expect(
      scenarioField(profile, scenario, "levers.retirementSpending")?.refusalOf(
        60_000,
      ),
    ).toEqual({
      path: ["assumptions", "inflation"],
      reason: { kind: "outsideLimits", limits: { min: 0, max: 0.06 } },
    });
  });
});
