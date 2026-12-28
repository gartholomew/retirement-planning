import { describe, expect, test } from "vitest";
import {
  rrspContributionRoomWording,
  tfsaContributionRoomWording,
} from "@/ui/householdSetup/contributionRoomWording";

describe("the RRSP contribution room's wording", () => {
  test.each([
    ["July", { year: 2026, month: 7 }],
    ["December", { year: 2026, month: 12 }],
    ["the next January", { year: 2027, month: 1 }],
    ["the next February", { year: 2027, month: 2 }],
  ])("names 2026's contribution room and RRSP deadline in %s", (_, month) => {
    // The RRSP deadline in 2026 is March 2, and in 2027 March 1.
    expect(rrspContributionRoomWording(month)).toMatchObject({
      statedContributionRoomLabel: "RRSP contribution room for 2026",
      uncountedContributionsLabel: "Contributed after March 2, 2026",
    });
  });

  test.each([
    ["March", { year: 2026, month: 3 }],
    ["June", { year: 2026, month: 6 }],
  ])(
    "names no date in %s, when the CRA may not have assessed the tax return",
    (_, month) => {
      expect(rrspContributionRoomWording(month)).toMatchObject({
        statedContributionRoomLabel: "RRSP contribution room",
        uncountedContributionsLabel:
          "Contributed since the latest assessed tax return",
      });
    },
  );
});

describe("the TFSA contribution room's wording", () => {
  test.each([
    ["May", { year: 2026, month: 5 }],
    ["December", { year: 2026, month: 12 }],
  ])("asks in %s for contributions since that January 1", (_, month) => {
    expect(tfsaContributionRoomWording(month)).toEqual({
      statedContributionRoomLabel: "2026 TFSA contribution room",
      uncountedContributionsLabel: "Contributed since January 1, 2026",
    });
  });

  test.each([
    ["January", { year: 2027, month: 1 }],
    ["April", { year: 2027, month: 4 }],
  ])("asks in %s for contributions since the January 1 before", (_, month) => {
    expect(tfsaContributionRoomWording(month)).toEqual({
      statedContributionRoomLabel: "2027 TFSA contribution room",
      uncountedContributionsLabel: "Contributed since January 1, 2026",
    });
  });
});
