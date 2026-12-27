import { describe, expect, expectTypeOf, test } from "vitest";
import {
  monthAfterBirthday,
  yearMonthSchema,
  type YearMonth,
} from "@/engine/dates";
import type { z } from "@/engine/zod";

describe("the year-month schema", () => {
  // tsc checks this, so the documented interface and the schema can't drift apart.
  test("parses to exactly the YearMonth type", () => {
    expectTypeOf<z.infer<typeof yearMonthSchema>>().toEqualTypeOf<YearMonth>();
  });
});

describe("the month after a birthday", () => {
  test("is January of the next year for a December birthday", () => {
    expect(monthAfterBirthday(70, { year: 1956, month: 12 })).toEqual({
      year: 2027,
      month: 1,
    });
  });
});
