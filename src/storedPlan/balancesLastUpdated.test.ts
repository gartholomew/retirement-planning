import { describe, expect, test } from "vitest";
import type { HouseholdProfile, Person, YearMonth } from "@/engine";
import {
  exampleHouseholdProfileWith,
  fcacExampleMortgage,
  withFacts,
  type DeepPartial,
} from "@/engine/exampleHousehold.helpers.test";
import { balancesLastUpdatedRefusals } from "@/storedPlan/balancesLastUpdated";
import { exampleStoredPlanWith } from "@/storedPlan/exampleStoredPlan.helpers.test";
import type { HouseholdAction } from "@/storedPlan/householdAction";
import { memoryStorage } from "@/storedPlan/storage";
import { inMemoryStoreOf, StoredPlanStore } from "@/storedPlan/storedPlanStore";

const july = { year: 2026, month: 7 };
const september = { year: 2026, month: 9 };
const october = { year: 2026, month: 10 };
const november = { year: 2026, month: 11 };

// The account fields the tests change, each above zero, so setting one to 0 changes it.
const accountsAboveZero = {
  rrsp: { statedContributionRoom: 12_000 },
  tfsa: { balance: 50_000, uncountedContributions: 1_000 },
  nonRegistered: { bookValue: 15_000 },
};
// Partner A's balances and the mortgage balance were updated in September, partner B's in July.
const before = exampleStoredPlanWith({
  plan: {
    householdProfile: {
      people: { partnerA: accountsAboveZero, partnerB: accountsAboveZero },
      mortgage: fcacExampleMortgage,
      balanceDate: september,
    },
  },
  balancesLastUpdated: {
    people: { partnerA: september, partnerB: july },
    mortgage: september,
  },
});

const householdEdit = (
  householdProfile: HouseholdProfile,
  clockMonth: YearMonth,
): HouseholdAction => ({
  type: "householdEdited",
  householdProfile,
  clockMonth,
});

describe("a household edit", () => {
  test("marks as updated only the people whose balances it changes", () => {
    const edited = withFacts(before.plan.householdProfile, {
      people: { partnerB: { tfsa: { balance: 70_000 } } },
    });
    const store = inMemoryStoreOf(before);
    store.changeStoredPlan(householdEdit(edited, november));
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.balancesLastUpdated",
      {
        people: { partnerA: september, partnerB: november },
        mortgage: september,
      },
    );
  });

  // Each row changes a field other than the account's balance, so comparing only the balances would fail.
  test.each<[string, DeepPartial<Person>]>([
    ["RRSP", { rrsp: { statedContributionRoom: 0 } }],
    ["TFSA", { tfsa: { uncountedContributions: 0 } }],
    ["non-registered account", { nonRegistered: { bookValue: 0 } }],
  ])("counts a change to the %s as a change to balances", (_, changedFacts) => {
    const edited = withFacts(before.plan.householdProfile, {
      people: { partnerA: changedFacts },
    });
    const store = inMemoryStoreOf(before);
    store.changeStoredPlan(householdEdit(edited, november));
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.balancesLastUpdated.people",
      { partnerA: november, partnerB: july },
    );
  });

  test("that changes a person's pay, and none of their accounts, doesn't mark their balances as updated", () => {
    const storedPlanWithPay = (pay: number) =>
      withFacts(before, {
        plan: { householdProfile: { people: { partnerA: { pay } } } },
      });
    const store = inMemoryStoreOf(storedPlanWithPay(70_000));
    store.changeStoredPlan(
      householdEdit(storedPlanWithPay(80_000).plan.householdProfile, november),
    );
    // A refused edit would leave the months alone too.
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.plan.householdProfile.people.partnerA.pay",
      80_000,
    );
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.balancesLastUpdated.people",
      { partnerA: september, partnerB: july },
    );
  });

  test("that changes no balance leaves the balances last updated as they were", () => {
    const edited = withFacts(before.plan.householdProfile, {
      spendingWhileWorking: 70_000,
    });
    const store = inMemoryStoreOf(before);
    store.changeStoredPlan(householdEdit(edited, november));
    // A refused edit would leave the months alone too.
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.plan.householdProfile.spendingWhileWorking",
      70_000,
    );
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.balancesLastUpdated",
      before.balancesLastUpdated,
    );
  });

  test("marks the mortgage balance as updated when it changes", () => {
    const edited = withFacts(before.plan.householdProfile, {
      mortgage: { balance: 290_000 },
    });
    const store = inMemoryStoreOf(before);
    store.changeStoredPlan(householdEdit(edited, november));
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.balancesLastUpdated",
      { people: { partnerA: september, partnerB: july }, mortgage: november },
    );
  });

  test("marks an added mortgage's balance as updated in the clock's month", () => {
    const withoutMortgage = withFacts(before, {
      plan: { householdProfile: { mortgage: null } },
      balancesLastUpdated: { mortgage: null },
    });
    const edited = withFacts(withoutMortgage.plan.householdProfile, {
      mortgage: fcacExampleMortgage,
    });
    const store = inMemoryStoreOf(withoutMortgage);
    store.changeStoredPlan(householdEdit(edited, november));
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.balancesLastUpdated.mortgage",
      november,
    );
  });

  test("clears the month a removed mortgage's balance was last updated", () => {
    const edited = withFacts(before.plan.householdProfile, { mortgage: null });
    const store = inMemoryStoreOf(before);
    store.changeStoredPlan(householdEdit(edited, november));
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.balancesLastUpdated.mortgage",
      null,
    );
  });
});

describe("a balance update", () => {
  test("marks every balance as updated in the clock's month, changed or not", () => {
    const store = inMemoryStoreOf(before);
    store.changeStoredPlan({
      type: "balancesUpdated",
      householdProfile: before.plan.householdProfile,
      clockMonth: november,
    });
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.balancesLastUpdated",
      {
        people: { partnerA: november, partnerB: november },
        mortgage: november,
      },
    );
  });
});

describe("the balances last updated a stored plan starts with", () => {
  test("are all in the balance date's month", () => {
    const store = new StoredPlanStore(memoryStorage());
    store.startStoredPlan(
      exampleHouseholdProfileWith({
        balanceDate: november,
        mortgage: fcacExampleMortgage,
      }),
    );
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.balancesLastUpdated",
      {
        people: { partnerA: november, partnerB: november },
        mortgage: november,
      },
    );
  });
});

describe("the month the mortgage balance was last updated", () => {
  test("is set exactly when there's a mortgage", () => {
    const refusalsWithMonth = (
      hasMortgage: boolean,
      mortgageMonth: YearMonth | null,
    ) =>
      balancesLastUpdatedRefusals(
        exampleHouseholdProfileWith({
          mortgage: hasMortgage ? fcacExampleMortgage : null,
          balanceDate: september,
        }),
        {
          people: { partnerA: september, partnerB: september },
          mortgage: mortgageMonth,
        },
      );
    const refused = [
      {
        path: ["balancesLastUpdated", "mortgage"],
        reason: { kind: "mortgageMonthMismatch" },
      },
    ];
    expect(refusalsWithMonth(true, september)).toEqual([]);
    expect(refusalsWithMonth(false, null)).toEqual([]);
    expect(refusalsWithMonth(false, september)).toEqual(refused);
    expect(refusalsWithMonth(true, null)).toEqual(refused);
  });
});

describe("the balance date", () => {
  test("is refused unless it's the latest of the balances last updated", () => {
    const refusalsWithBalanceDate = (balanceDate: YearMonth) =>
      balancesLastUpdatedRefusals(
        exampleHouseholdProfileWith({
          mortgage: fcacExampleMortgage,
          balanceDate,
        }),
        { people: { partnerA: september, partnerB: july }, mortgage: october },
      );
    const refused = [
      {
        path: ["plan", "householdProfile", "balanceDate"],
        reason: { kind: "balanceDateNotLatest" },
      },
    ];
    // The mortgage balance's October is the latest.
    expect(refusalsWithBalanceDate(october)).toEqual([]);
    expect(refusalsWithBalanceDate(september)).toEqual(refused);
    expect(refusalsWithBalanceDate(november)).toEqual(refused);
  });
});
