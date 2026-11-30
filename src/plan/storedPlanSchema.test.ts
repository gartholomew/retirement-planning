import { describe, expect, expectTypeOf, test } from "vitest";
import { z, type YearMonth } from "@/engine";
import { fcacExampleMortgage } from "@/engine/exampleHousehold.helpers.test";
import {
  examplePlanWith,
  savedScenarioWith,
} from "@/plan/examplePlan.helpers.test";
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
    const plan = examplePlanWith({
      plan: {
        householdProfile: { balanceDate: { year: 2026, month: 9 } },
        scenarios: [
          scenarioRetiringIn("a", 2027),
          scenarioRetiringIn("b", 2026),
        ],
      },
    });
    expect(storedPlanSchema.safeParse(plan).error?.issues).toMatchObject([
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
        examplePlanWith({
          plan: { scenarios: ids.map((id) => savedScenarioWith({ id })) },
        }),
      ).error?.issues;
    expect(issuesWithIds("a", "b")).toBeUndefined();
    expect(issuesWithIds("a", "a")).toMatchObject([
      { path: ["plan", "scenarios", 1, "id"] },
    ]);
  });
});

describe("the month the mortgage balance was last updated", () => {
  test("is set exactly when there's a mortgage", () => {
    const updated = { year: 2026, month: 9 };
    const issuesWithMonth = (
      hasMortgage: boolean,
      mortgageMonth: YearMonth | null,
    ) =>
      storedPlanSchema.safeParse(
        examplePlanWith({
          plan: {
            householdProfile: {
              mortgage: hasMortgage ? fcacExampleMortgage : null,
              balanceDate: updated,
            },
          },
          balancesLastUpdated: {
            people: { first: updated, second: updated },
            mortgage: mortgageMonth,
          },
        }),
      ).error?.issues;
    const refused = [{ path: ["balancesLastUpdated", "mortgage"] }];
    expect(issuesWithMonth(true, updated)).toBeUndefined();
    expect(issuesWithMonth(false, null)).toBeUndefined();
    expect(issuesWithMonth(false, updated)).toMatchObject(refused);
    expect(issuesWithMonth(true, null)).toMatchObject(refused);
  });
});

describe("the balance date", () => {
  test("is refused unless it's the latest of the balances last updated", () => {
    const issuesWithBalanceDate = (balanceDate: YearMonth) =>
      storedPlanSchema.safeParse(
        examplePlanWith({
          plan: {
            householdProfile: { mortgage: fcacExampleMortgage, balanceDate },
          },
          balancesLastUpdated: {
            people: {
              first: { year: 2026, month: 9 },
              second: { year: 2026, month: 7 },
            },
            mortgage: { year: 2026, month: 10 },
          },
        }),
      ).error?.issues;
    const refused = [{ path: ["plan", "householdProfile", "balanceDate"] }];
    // The mortgage balance's October is the latest.
    expect(issuesWithBalanceDate({ year: 2026, month: 10 })).toBeUndefined();
    expect(issuesWithBalanceDate({ year: 2026, month: 9 })).toMatchObject(
      refused,
    );
    expect(issuesWithBalanceDate({ year: 2026, month: 11 })).toMatchObject(
      refused,
    );
  });
});
