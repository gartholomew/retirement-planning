import { describe, expect, test } from "vitest";
import { doesStatedRrspContributionRoomIncludeJanuaryAdditionIn } from "@/engine/householdProfile";

describe("the stated RRSP contribution room", () => {
  test("doesn't include 1 January's addition in February", () => {
    expect(
      doesStatedRrspContributionRoomIncludeJanuaryAdditionIn({
        year: 2027,
        month: 2,
      }),
    ).toBe(false);
  });

  test("is taken as including 1 January's addition from March", () => {
    expect(
      doesStatedRrspContributionRoomIncludeJanuaryAdditionIn({
        year: 2027,
        month: 3,
      }),
    ).toBe(true);
  });
});
