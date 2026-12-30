import { describe, expect, test } from "vitest";
import { doesStatedRrspContributionRoomIncludeYearOf } from "@/engine/householdProfile";

describe("the stated RRSP contribution room", () => {
  test("doesn't include 1 January's addition in February", () => {
    expect(
      doesStatedRrspContributionRoomIncludeYearOf({ year: 2027, month: 2 }),
    ).toBe(false);
  });

  test("is taken as including 1 January's addition from March", () => {
    expect(
      doesStatedRrspContributionRoomIncludeYearOf({ year: 2027, month: 3 }),
    ).toBe(true);
  });
});
