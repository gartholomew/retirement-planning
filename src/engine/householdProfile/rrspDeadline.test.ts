import { describe, expect, test } from "vitest";
import { rrspDeadlineIn } from "@/engine/householdProfile";

describe("the RRSP deadline", () => {
  // The end of each "2nd contribution period" in CRA's table:
  // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/financial-slips-summaries/rrsp-contribution-receipt-return/contribution-year.html
  test.each([
    ["day 60 of the year", 2027, new Date(2027, 2, 1)],
    ["February 29, day 60 of a leap year", 2024, new Date(2024, 1, 29)],
    ["the Monday after a day 60 on a Saturday", 2025, new Date(2025, 2, 3)],
    ["the Monday after a day 60 on a Sunday", 2026, new Date(2026, 2, 2)],
  ])("is %s", (_, year, deadline) => {
    expect(rrspDeadlineIn(year)).toEqual(deadline);
  });
});
