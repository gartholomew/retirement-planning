import { describe, expectTypeOf, test } from "vitest";
import { scenarioSchema, type Scenario } from "@/engine/scenario/scenario";
import type { z } from "@/engine/zod";

describe("the scenario schema", () => {
  // tsc checks this, so the documented interface and the schema can't drift apart.
  test("parses to exactly the Scenario type", () => {
    expectTypeOf<z.infer<typeof scenarioSchema>>().toEqualTypeOf<Scenario>();
  });
});
