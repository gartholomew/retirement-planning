import { describe, expect, test } from "vitest";
import { eachPartner, newScenario } from "@/engine";
import {
  exampleProfileWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import { newPlan } from "@/plan/newPlan";
import { openStoredPlan } from "@/plan/storage";

const balanceDate = { year: 2026, month: 11 };

describe("a new plan", () => {
  test.each([
    ["without a mortgage", null],
    ["with a mortgage", fcacExampleMortgage],
  ])("opens through the load boundary, %s", (_case, mortgage) => {
    const storedPlan = newPlan(
      exampleProfileWith({ balanceDate, mortgage }),
      "first",
    );
    expect(openStoredPlan(storedPlan)).toEqual({
      status: "opened",
      storedPlan,
    });
  });

  test("holds one scenario, Scenario 1, at the new-scenario defaults", () => {
    const householdProfile = exampleProfileWith({ balanceDate });
    expect(newPlan(householdProfile, "first").plan).toEqual({
      householdProfile,
      scenarios: [
        { id: "first", name: "Scenario 1", ...newScenario(householdProfile) },
      ],
    });
  });

  test("counts every balance as updated in the balance date's month", () => {
    const profile = exampleProfileWith({
      balanceDate,
      mortgage: fcacExampleMortgage,
    });
    const months = { balance: balanceDate, roomLeft: balanceDate };
    expect(newPlan(profile, "first").positionUpdateMonths).toEqual({
      people: eachPartner(() => ({
        rrsp: months,
        tfsa: months,
        nonRegistered: { balance: balanceDate, bookValue: balanceDate },
      })),
      mortgageBalance: balanceDate,
    });
  });
});
