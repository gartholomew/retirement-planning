import { describe, expectTypeOf, test } from "vitest";
import type { z } from "@/engine/zod";
import { yearMonthSchema, type YearMonth } from "@/engine/dates";
import {
  householdProfileSchema,
  type HouseholdProfile,
} from "@/engine/householdProfile";
import { scenarioSchema, type Scenario } from "@/engine/scenario";

describe("each schema", () => {
  // Checked by tsc: the documented interfaces and the schemas can't drift apart.
  test("parses to exactly its documented type", () => {
    expectTypeOf<
      z.infer<typeof householdProfileSchema>
    >().toEqualTypeOf<HouseholdProfile>();
    expectTypeOf<z.infer<typeof scenarioSchema>>().toEqualTypeOf<Scenario>();
    expectTypeOf<z.infer<typeof yearMonthSchema>>().toEqualTypeOf<YearMonth>();
  });
});
