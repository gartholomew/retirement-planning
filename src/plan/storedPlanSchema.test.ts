import { expect, expectTypeOf, test } from "vitest";
import { z } from "@/engine";
import { SCHEMA_VERSION } from "@/plan/migrations";
import { storedPlanSchema, type StoredPlan } from "@/plan/storedPlanSchema";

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
