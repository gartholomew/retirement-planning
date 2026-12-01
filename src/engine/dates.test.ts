import { describe, expectTypeOf, test } from "vitest";
import { yearMonthSchema, type YearMonth } from "@/engine/dates";
import type { z } from "@/engine/zod";

describe("the year-month schema", () => {
  // tsc checks this, so the documented interface and the schema can't drift apart.
  test("parses to exactly the YearMonth type", () => {
    expectTypeOf<z.infer<typeof yearMonthSchema>>().toEqualTypeOf<YearMonth>();
  });
});
