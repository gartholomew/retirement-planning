import { describe, expect, expectTypeOf, test } from "vitest";
import { z } from "@/engine";
import {
  exampleStoredPlanWith,
  savedScenarioWith,
} from "@/plan/exampleStoredPlan.helpers.test";
import { SCHEMA_VERSION } from "@/plan/migrations";
import { storedPlanSchema, type StoredPlan } from "@/plan/storedPlanSchema";

describe("the stored plan", () => {
  // Checked by tsc: the documented interfaces and the schema can't drift apart.
  test("parses to exactly its documented type", () => {
    expectTypeOf<
      z.infer<typeof storedPlanSchema>
    >().toEqualTypeOf<StoredPlan>();
  });

  test("has the shape in this version's snapshot", async () => {
    // A changed shape needs a new schema version, an upgrade and a fixture: never an edited snapshot.
    await expect(
      `${JSON.stringify(z.toJSONSchema(storedPlanSchema), null, 2)}\n`,
    ).toMatchFileSnapshot(`./versions/v${String(SCHEMA_VERSION)}/schema.json`);
  });
});

describe("a saved scenario", () => {
  test("that doesn't fit its household is refused at its place in the plan", () => {
    const scenarioRetiringIn = (id: string, plannedRetirementYear: number) =>
      savedScenarioWith({
        id,
        levers: { people: { first: { plannedRetirementYear } } },
      });
    // 2026 is the balance date's year, which has begun.
    const storedPlan = exampleStoredPlanWith({
      plan: {
        householdProfile: { balanceDate: { year: 2026, month: 9 } },
        scenarios: [
          scenarioRetiringIn("a", 2027),
          scenarioRetiringIn("b", 2026),
        ],
      },
    });
    expect(storedPlanSchema.safeParse(storedPlan).error?.issues).toMatchObject([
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
      },
    ]);
  });

  test("is refused when an earlier scenario has its id", () => {
    const issuesWithIds = (...ids: string[]) =>
      storedPlanSchema.safeParse(
        exampleStoredPlanWith({
          plan: { scenarios: ids.map((id) => savedScenarioWith({ id })) },
        }),
      ).error?.issues;
    expect(issuesWithIds("a", "b")).toBeUndefined();
    expect(issuesWithIds("a", "a")).toMatchObject([
      { path: ["plan", "scenarios", 1, "id"] },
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
    expect(storedPlanSchema.safeParse(storedPlan).error?.issues).toMatchObject([
      { path: ["balancesLastUpdated", "mortgage"] },
    ]);
  });
});
