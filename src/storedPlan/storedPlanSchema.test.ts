import { describe, expect, expectTypeOf, test } from "vitest";
import { z } from "@/engine";
import { SCHEMA_VERSION } from "@/storedPlan/migrations";
import {
  storedPlanSchema,
  type StoredPlan,
} from "@/storedPlan/storedPlanSchema";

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
