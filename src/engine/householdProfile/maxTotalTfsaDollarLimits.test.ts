import { describe, expect, test } from "vitest";
import { maxTotalTfsaDollarLimitsAt } from "@/engine/householdProfile";

const balanceDate = { year: 2026, month: 9 };

describe("the TFSA dollar limits a person can have been given", () => {
  // ITA s.207.01(1) "unused TFSA contribution room" (a) and (b) C, 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
  // Each figure adds up the TFSA dollar limits in CRA's table: https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
  test.each([
    // Turned 18 in 2003, before the first TFSA dollar limit, 2009's.
    ["2009", { year: 1985, month: 3 }, 109_000],
    // Turned 18 in the last month of 2018, which still gives them all of 2018's TFSA dollar limit.
    ["the year they turned 18", { year: 2000, month: 12 }, 57_000],
  ])(
    "add up from %s to the balance date's year",
    (_, born, maxTotalTfsaDollarLimits) => {
      expect(maxTotalTfsaDollarLimitsAt(balanceDate, born)).toBe(
        maxTotalTfsaDollarLimits,
      );
    },
  );
});
