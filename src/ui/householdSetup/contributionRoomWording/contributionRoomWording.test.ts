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
  ])(
    "names 2026's contribution room and RRSP deadline in %s",
    (_, balanceDate) => {
      // The RRSP deadline in 2026 is March 2, and in 2027 March 1:
      // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/financial-slips-summaries/rrsp-contribution-receipt-return/contribution-year.html
      expect(
        rrspContributionRoomWording(balanceDate, { isRetired: false }),
      ).toMatchObject({
        statedContributionRoomLabel: "RRSP contribution room for 2026",
        uncountedContributionsLabel: "Contributed after March 2, 2026",
      });
    },
  );

  test.each([
    ["January", { year: 2027, month: 1 }],
    ["February", { year: 2027, month: 2 }],
  ])(
    "says in %s that the planner adds the year's contribution room",
    (_, balanceDate) => {
      expect(
        rrspContributionRoomWording(balanceDate, { isRetired: false })
          .statedContributionRoomHelp,
      ).toContain("The planner adds 2027's contribution room from 2026's pay.");
    },
  );

  test("says nothing in January of adding contribution room for someone already retired", () => {
    expect(
      rrspContributionRoomWording(
        { year: 2027, month: 1 },
        { isRetired: true },
      ),
    ).toMatchObject({
      statedContributionRoomLabel: "RRSP contribution room for 2026",
      statedContributionRoomHelp:
        "Use the contribution room, not the deduction limit.",
    });
  });

  test.each([
    ["March", { year: 2026, month: 3 }],
    ["July", { year: 2026, month: 7 }],
  ])("says nothing in %s of adding contribution room", (_, balanceDate) => {
    expect(
      rrspContributionRoomWording(balanceDate, { isRetired: false })
        .statedContributionRoomHelp,
    ).not.toContain("The planner adds");
  });

  test.each([
    ["March", { year: 2026, month: 3 }],
    ["June", { year: 2026, month: 6 }],
  ])(
    "names no date in %s, when the CRA may not have assessed the tax return",
    (_, balanceDate) => {
      expect(
        rrspContributionRoomWording(balanceDate, { isRetired: false }),
      ).toMatchObject({
        statedContributionRoomLabel: "RRSP contribution room",
        uncountedContributionsLabel:
          "Contributions not on the latest assessed tax return",
      });
    },
  );
});

describe("the TFSA contribution room's wording", () => {
  test.each([
    ["May", { year: 2026, month: 5 }],
    ["December", { year: 2026, month: 12 }],
  ])(
    "asks in %s for contributions since January 1 of the same year",
    (_, balanceDate) => {
      expect(tfsaContributionRoomWording(balanceDate)).toEqual({
        statedContributionRoomLabel: "TFSA contribution room for 2026",
        uncountedContributionsLabel: "Contributed since January 1, 2026",
      });
    },
  );

  test.each([
    ["January", { year: 2027, month: 1 }],
    ["April", { year: 2027, month: 4 }],
  ])(
    "asks in %s for contributions since January 1 of the year before",
    (_, balanceDate) => {
      expect(tfsaContributionRoomWording(balanceDate)).toEqual({
        statedContributionRoomLabel: "TFSA contribution room for 2027",
        uncountedContributionsLabel: "Contributed since January 1, 2026",
      });
    },
  );
});
