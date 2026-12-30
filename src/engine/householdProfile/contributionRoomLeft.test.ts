import { describe, expect, test } from "vitest";
import { contributionRoomLeftIn } from "@/engine/householdProfile";

describe("the contribution room left in a registered account", () => {
  test("is the stated contribution room less the uncounted contributions", () => {
    expect(
      contributionRoomLeftIn({
        balance: 50_000,
        statedContributionRoom: 14_000,
        uncountedContributions: 5_000,
      }),
    ).toBe(9_000);
  });

  test("is $0 when the uncounted contributions are more than the stated contribution room", () => {
    expect(
      contributionRoomLeftIn({
        balance: 50_000,
        statedContributionRoom: 5_000,
        uncountedContributions: 7_000,
      }),
    ).toBe(0);
  });

  test.each([
    ["uncounted contributions", 14_000, null, 14_000],
    ["stated contribution room", null, 5_000, 0],
  ])(
    "counts blank %s as zero",
    (
      _,
      statedContributionRoom,
      uncountedContributions,
      expectedContributionRoomLeft,
    ) => {
      expect(
        contributionRoomLeftIn({
          balance: null,
          statedContributionRoom,
          uncountedContributions,
        }),
      ).toBe(expectedContributionRoomLeft);
    },
  );
});
