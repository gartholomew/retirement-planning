import { describe, expect, test } from "vitest";
import { newScenario, type HouseholdProfile } from "@/engine";
import {
  exampleProfileWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import { newPlan, storedPlanFromLink } from "@/plan/newPlan";
import { openStoredPlan } from "@/plan/storage";
import type { Plan } from "@/plan/storedPlanSchema";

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

  test("marks every balance as updated in the balance date's month", () => {
    const profile = exampleProfileWith({
      balanceDate,
      mortgage: fcacExampleMortgage,
    });
    expect(newPlan(profile, "first").balancesLastUpdated).toEqual({
      people: { first: balanceDate, second: balanceDate },
      mortgage: balanceDate,
    });
  });
});

describe("a plan opened from a link", () => {
  const linkedPlan = (householdProfile: HouseholdProfile): Plan => ({
    householdProfile,
    scenarios: [
      { id: "a", name: "Retire at 60", ...newScenario(householdProfile) },
    ],
  });
  // "key" and "salt" in base64url.
  const passphraseKey = { key: "a2V5", salt: "c2FsdA" };
  const sharedAt = 1_795_000_000_000;

  test("holds the link's plan and passphrase key, as shared when the link was made", () => {
    const plan = linkedPlan(exampleProfileWith({ balanceDate }));
    expect(storedPlanFromLink(plan, passphraseKey, sharedAt)).toMatchObject({
      plan,
      lastShare: { at: sharedAt, plan },
      passphraseKey,
    });
  });

  test("marks every balance as updated in the link's balance date's month", () => {
    const plan = linkedPlan(
      exampleProfileWith({ balanceDate, mortgage: fcacExampleMortgage }),
    );
    expect(
      storedPlanFromLink(plan, passphraseKey, sharedAt).balancesLastUpdated,
    ).toEqual({
      people: { first: balanceDate, second: balanceDate },
      mortgage: balanceDate,
    });
  });

  test.each([
    ["without a mortgage", null],
    ["with a mortgage", fcacExampleMortgage],
  ])("opens through the load boundary, %s", (_case, mortgage) => {
    const storedPlan = storedPlanFromLink(
      linkedPlan(exampleProfileWith({ balanceDate, mortgage })),
      passphraseKey,
      sharedAt,
    );
    expect(openStoredPlan(storedPlan)).toEqual({
      status: "opened",
      storedPlan,
    });
  });
});
