import { expect, test } from "vitest";
import type { Mortgage } from "@/engine";
import { examplePlan } from "@/plan/examplePlan";
import { SCHEMA_VERSION } from "@/plan/migrations";
import { loadPlan, openStoredPlan, savePlan } from "@/plan/storage";
import type { SavedScenario, StoredPlan } from "@/plan/storedPlanSchema";

// One fictional stored plan for each schema version.
const fixtures = import.meta.glob<unknown>(
  "/src/plan/versions/*/fixture.json",
  { eager: true, import: "default" },
);

test("every committed fixture opens through the upgrades", () => {
  expect(Object.keys(fixtures)).toContain(
    `/src/plan/versions/v${String(SCHEMA_VERSION)}/fixture.json`,
  );
  for (const fixture of Object.values(fixtures)) {
    expect(openStoredPlan(fixture).kind).toBe("opened");
  }
});

test("a copy from a newer version of the planner is refused as newer, not as damaged", () => {
  expect(openStoredPlan({ schemaVersion: SCHEMA_VERSION + 1 }).kind).toBe(
    "newer",
  );
});

test("a copy without a readable schema version is refused", () => {
  for (const data of [null, "plan", {}, { schemaVersion: 0 }, []]) {
    expect(openStoredPlan(data).kind).toBe("refused");
  }
});

test("the example household opens, with something in every part of the profile", () => {
  expect(openStoredPlan(examplePlan).kind).toBe("opened");
  const { people, mortgage } = examplePlan.plan.householdProfile;
  const both = Object.values(people);
  for (const person of both) {
    expect(person.cppEarningsTable).toMatch(/^Year\s+Your contributions/);
    for (const account of [person.rrsp, person.tfsa, person.nonRegistered]) {
      expect(account.balance).toBeGreaterThan(0);
    }
  }
  expect(mortgage).not.toBeNull();
  expect(both.filter((person) => person.employerShares)).toHaveLength(1);
});

// A browser's local storage, holding one plan.
function storageHolding(text: string | null) {
  const storage = {
    text,
    getItem: () => storage.text,
    setItem: (_key: string, value: string) => {
      storage.text = value;
    },
  };
  return storage;
}

test("a saved plan loads back unchanged", () => {
  const storage = storageHolding(null);
  savePlan(storage, examplePlan);
  expect(loadPlan(storage)).toEqual({
    kind: "opened",
    storedPlan: examplePlan,
  });
});

test("with nothing stored there's no plan to open", () => {
  expect(loadPlan(storageHolding(null))).toBeNull();
});

test("a stored copy that can't be read or fails validation is refused and left untouched", () => {
  const unreadable = '{"schemaVersion": 1, "plan": ';
  const invalid = JSON.stringify({ ...examplePlan, passphraseKey: "" });
  for (const text of [unreadable, invalid]) {
    const storage = storageHolding(text);
    expect(loadPlan(storage)?.kind).toBe("refused");
    expect(storage.text).toBe(text);
  }
});

test("a plan that fails validation is never saved, so storage keeps one the next load opens", () => {
  const storage = storageHolding(JSON.stringify(examplePlan));
  const broken = structuredClone(examplePlan);
  broken.plan.householdProfile.spendingWhileWorking = Number.NaN;
  expect(() => {
    savePlan(storage, broken);
  }).toThrow();
  expect(storage.text).toBe(JSON.stringify(examplePlan));
});

// Opens a copy of the example household with one change. Its balance date is September 2026. Alex, the first,
// was born in 1985, holds employer shares and dies at 95 in its one scenario; Sam, the second, born 1987, at 97.
function openEdited(
  edit: (storedPlan: StoredPlan, scenario: SavedScenario) => void,
) {
  const copy = structuredClone(examplePlan);
  const [scenario] = copy.plan.scenarios;
  if (!scenario) throw new Error("The example household has no scenario");
  edit(copy, scenario);
  return openStoredPlan(copy).kind;
}

test("numbers keep out NaN and Infinity", () => {
  for (const value of [Number.NaN, Infinity, -Infinity]) {
    expect(
      openEdited(({ plan }) => {
        plan.householdProfile.people.first.rrsp.balance = value;
      }),
    ).toBe("refused");
  }
});

test("each person is 18 or older at the balance date", () => {
  const bornIn = (month: number) =>
    openEdited(({ plan }) => {
      plan.householdProfile.people.first.born = { year: 2008, month };
    });
  expect(bornIn(9)).toBe("opened");
  expect(bornIn(10)).toBe("refused");
});

test("years abroad are at most the years since turning 18", () => {
  // Sam is 39 at the balance date.
  const abroad = (years: number) =>
    openEdited(({ plan }) => {
      plan.householdProfile.people.second.yearsAbroad = years;
    });
  expect(abroad(21)).toBe("opened");
  expect(abroad(22)).toBe("refused");
});

test("the most recent share purchase isn't in the future", () => {
  const boughtIn = (purchaseYear: number) =>
    openEdited(({ plan }) => {
      plan.householdProfile.people.first.employerShares = { purchaseYear };
    });
  expect(boughtIn(2026)).toBe("opened");
  expect(boughtIn(2027)).toBe("refused");
});

// Edits the example's mortgage, which is $385,000 at 4.19%, paid $2,100 monthly and first borrowed as $480,000.
const openMortgage = (edit: Partial<Mortgage>) =>
  openEdited(({ plan }) => {
    Object.assign(plan.householdProfile.mortgage ?? {}, edit);
  });

test("a regular payment must cover a payment's interest", () => {
  // FCAC's worked example: $300,000 at 2.50% over 25 years is $1,343.90 a month.
  const fcac = { balance: 300_000, rate: 0.025, paymentsPerYear: 12 } as const;
  expect(openMortgage({ ...fcac, regularPayment: 1_343.9 })).toBe("opened");
  // Less than a month's simple interest, $625.
  expect(openMortgage({ ...fcac, regularPayment: 600 })).toBe("refused");
});

test("the interest rate is above 0% and at most 25%", () => {
  const atRate = (rate: number) =>
    openMortgage({ rate, regularPayment: 10_000 });
  expect(atRate(0.25)).toBe("opened");
  expect(atRate(0.2501)).toBe("refused");
  expect(atRate(0)).toBe("refused");
});

test("the current term hasn't ended and ends within 10 years", () => {
  const termEnds = (year: number, month: number) =>
    openMortgage({ termEnd: { year, month } });
  expect(termEnds(2026, 9)).toBe("opened");
  expect(termEnds(2026, 8)).toBe("refused");
  expect(termEnds(2036, 9)).toBe("opened");
  expect(termEnds(2036, 10)).toBe("refused");
});

test("the amount first borrowed is at least the balance owed", () => {
  expect(openMortgage({ amountFirstBorrowed: 385_000 })).toBe("opened");
  expect(openMortgage({ amountFirstBorrowed: 384_999 })).toBe("refused");
});

test("the mortgage balance has an update month exactly when there's a mortgage", () => {
  const months = (hasMortgage: boolean, hasMonth: boolean) =>
    openEdited((storedPlan) => {
      if (!hasMortgage) storedPlan.plan.householdProfile.mortgage = null;
      if (!hasMonth) storedPlan.positionUpdateMonths.mortgageBalance = null;
    });
  expect(months(false, false)).toBe("opened");
  expect(months(false, true)).toBe("refused");
  expect(months(true, false)).toBe("refused");
});
