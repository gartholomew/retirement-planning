import { describe, expect, expectTypeOf, test } from "vitest";
import { z } from "@/engine";
import {
  LINK_VERSION,
  planLinkContentsSchema,
  planLinkPartsSchema,
} from "@/planLink/planLinkSchema";
import type { PlanLinkContents } from "@/storedPlan";

// A changed shape needs a new link version and a fixture: never an edited snapshot.
describe("a plan link", () => {
  test("has the parts in this version's snapshot", async () => {
    await expect(
      `${JSON.stringify(z.toJSONSchema(planLinkPartsSchema), null, 2)}\n`,
    ).toMatchFileSnapshot(`./versions/v${String(LINK_VERSION)}/parts.json`);
  });

  test("has the contents in this version's snapshot", async () => {
    await expect(
      `${JSON.stringify(z.toJSONSchema(planLinkContentsSchema), null, 2)}\n`,
    ).toMatchFileSnapshot(`./versions/v${String(LINK_VERSION)}/contents.json`);
  });

  // Checked by tsc: the stored plan's documented contents and the schema can't drift apart.
  test("has contents that parse to exactly their documented type", () => {
    expectTypeOf<
      z.infer<typeof planLinkContentsSchema>
    >().toEqualTypeOf<PlanLinkContents>();
  });
});
