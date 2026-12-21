import { describe, expect, test } from "vitest";
import { exampleStoredPlan } from "@/storedPlan/exampleStoredPlan";
import {
  exampleStoredPlanWith,
  savedScenarioWith,
} from "@/storedPlan/exampleStoredPlan.helpers.test";
import { storedPlanCheck } from "@/storedPlan/storedPlanCheck";

describe("a stored plan with nothing refused", () => {
  test("is returned with no refusals", () => {
    expect(storedPlanCheck(exampleStoredPlan)).toEqual({
      refusals: [],
      storedPlan: exampleStoredPlan,
    });
  });
});

describe("a value the stored plan schema refuses", () => {
  test("in a saved scenario is refused once", () => {
    const storedPlan = exampleStoredPlanWith({
      plan: {
        scenarios: [
          savedScenarioWith({ levers: { retirementSpending: Number.NaN } }),
        ],
      },
    });
    expect(storedPlanCheck(storedPlan)).toEqual({
      refusals: [
        {
          path: ["plan", "scenarios", 0, "levers", "retirementSpending"],
          reason: { kind: "notANumber" },
        },
      ],
      storedPlan: null,
    });
  });
});

describe("the household profile", () => {
  test("is refused at its place in the stored plan", () => {
    const storedPlan = exampleStoredPlanWith({
      plan: {
        householdProfile: {
          mortgage: { balance: 385_000, amountFirstBorrowed: 384_999 },
        },
      },
    });
    expect(storedPlanCheck(storedPlan)).toEqual({
      refusals: [
        {
          path: ["plan", "householdProfile", "mortgage", "amountFirstBorrowed"],
          reason: { kind: "firstBorrowedBelowBalance" },
        },
      ],
      storedPlan: null,
    });
  });
});

describe("a saved scenario", () => {
  test("that doesn't fit its household is refused at its place in the plan", () => {
    const scenarioRetiringIn = (id: string, plannedRetirementYear: number) =>
      savedScenarioWith({
        id,
        levers: { people: { first: { plannedRetirementYear } } },
      });
    // 2026 is the balance date's year, which has begun. The scenario rules' own tests pin the limits.
    const storedPlan = exampleStoredPlanWith({
      plan: {
        householdProfile: { balanceDate: { year: 2026, month: 9 } },
        scenarios: [
          scenarioRetiringIn("a", 2027),
          scenarioRetiringIn("b", 2026),
        ],
      },
    });
    expect(storedPlanCheck(storedPlan)).toMatchObject({
      refusals: [
        {
          path: [
            "plan",
            "scenarios",
            1,
            "levers",
            "people",
            "first",
            "plannedRetirementYear",
          ],
          reason: { kind: "outsideLimits" },
        },
      ],
      storedPlan: null,
    });
  });

  test("is refused when an earlier scenario has its id", () => {
    const refusalsWithIds = (...ids: string[]) =>
      storedPlanCheck(
        exampleStoredPlanWith({
          plan: { scenarios: ids.map((id) => savedScenarioWith({ id })) },
        }),
      ).refusals;
    expect(refusalsWithIds("a", "b")).toEqual([]);
    expect(refusalsWithIds("a", "a")).toEqual([
      { path: ["plan", "scenarios", 1, "id"], reason: { kind: "repeatedId" } },
    ]);
  });
});

describe("the balances last updated", () => {
  test("are refused where they don't fit the household profile", () => {
    // A month for the mortgage balance, in a household without a mortgage.
    const september = { year: 2026, month: 9 };
    const storedPlan = exampleStoredPlanWith({
      plan: { householdProfile: { mortgage: null, balanceDate: september } },
      balancesLastUpdated: {
        people: { first: september, second: september },
        mortgage: september,
      },
    });
    expect(storedPlanCheck(storedPlan)).toEqual({
      refusals: [
        {
          path: ["balancesLastUpdated", "mortgage"],
          reason: { kind: "mortgageMonthMismatch" },
        },
      ],
      storedPlan: null,
    });
  });
});

describe("the plan as last shared", () => {
  test("is refused as the plan is, at its place in the stored plan", () => {
    const storedPlan = exampleStoredPlanWith({
      lastShare: {
        at: 0,
        plan: {
          ...exampleStoredPlan.plan,
          scenarios: [
            savedScenarioWith({ id: "a" }),
            savedScenarioWith({ id: "a" }),
          ],
        },
      },
    });
    expect(storedPlanCheck(storedPlan)).toEqual({
      refusals: [
        {
          path: ["lastShare", "plan", "scenarios", 1, "id"],
          reason: { kind: "repeatedId" },
        },
      ],
      storedPlan: null,
    });
  });
});
