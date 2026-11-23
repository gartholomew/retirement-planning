import { expect, expectTypeOf, test } from "vitest";
import {
  exampleHouseholdProfile,
  exampleScenario,
  z,
  type HouseholdProfile,
  type YearMonth,
} from "@/engine";
import { examplePlan } from "@/plan/examplePlan";
import { SCHEMA_VERSION } from "@/plan/migrations";
import {
  storedPlanSchema,
  type SavedScenario,
  type StoredPlan,
} from "@/plan/storedPlanSchema";

// Checked by tsc: the documented interfaces and the schema can't drift apart.
test("the stored plan parses to exactly its documented type", () => {
  expectTypeOf<z.infer<typeof storedPlanSchema>>().toEqualTypeOf<StoredPlan>();
});

test("the stored plan's shape matches this version's snapshot", async () => {
  // A changed shape needs a new schema version, an upgrade and a fixture: never an edited snapshot.
  await expect(
    `${JSON.stringify(z.toJSONSchema(storedPlanSchema), null, 2)}\n`,
  ).toMatchFileSnapshot(`./versions/v${String(SCHEMA_VERSION)}/schema.json`);
});

// The fields a stored plan is refused on, as dotted paths.
const refusedFields = (storedPlan: StoredPlan) =>
  storedPlanSchema
    .safeParse(storedPlan)
    .error?.issues.map(({ path }) => path.join(".")) ?? [];

// The example plan with this household profile and these scenarios.
const planWith = (
  householdProfile: HouseholdProfile,
  ...scenarios: SavedScenario[]
): StoredPlan => ({
  ...examplePlan,
  plan: { householdProfile, scenarios },
});

const savedScenario = (id: string, firstRetires: number): SavedScenario => ({
  ...exampleScenario,
  id,
  name: id,
  people: {
    ...exampleScenario.people,
    first: {
      ...exampleScenario.people.first,
      plannedRetirementYear: firstRetires,
    },
  },
});

test("a scenario that doesn't fit its household is refused at its place in the plan", () => {
  const profile = {
    ...exampleHouseholdProfile,
    balanceDate: { year: 2026, month: 9 },
  };
  // 2026 is the balance date's year, which has begun.
  const plan = planWith(
    profile,
    savedScenario("a", 2027),
    savedScenario("b", 2026),
  );
  expect(refusedFields(plan)).toEqual([
    "plan.scenarios.1.people.first.plannedRetirementYear",
  ]);
});

test("each scenario keeps its own id", () => {
  const withIds = (...ids: string[]) =>
    refusedFields(
      planWith(
        exampleHouseholdProfile,
        ...ids.map((id) => savedScenario(id, 2050)),
      ),
    );
  expect(withIds("a", "b")).toEqual([]);
  expect(withIds("a", "a")).toEqual(["plan.scenarios.1.id"]);
});

test("the mortgage balance has an update month exactly when there's a mortgage", () => {
  const { mortgage } = exampleHouseholdProfile;
  const updated = { year: 2026, month: 9 };
  const months = (
    hasMortgage: boolean,
    mortgageBalance: YearMonth | null,
  ): string[] =>
    refusedFields({
      ...examplePlan,
      plan: {
        ...examplePlan.plan,
        householdProfile: {
          ...exampleHouseholdProfile,
          mortgage: hasMortgage ? mortgage : null,
        },
      },
      positionUpdateMonths: {
        ...examplePlan.positionUpdateMonths,
        mortgageBalance,
      },
    });
  expect(months(true, updated)).toEqual([]);
  expect(months(false, null)).toEqual([]);
  expect(months(false, updated)).toEqual([
    "positionUpdateMonths.mortgageBalance",
  ]);
  expect(months(true, null)).toEqual(["positionUpdateMonths.mortgageBalance"]);
});
