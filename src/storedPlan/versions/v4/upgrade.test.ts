import { describe, expect, test } from "vitest";
import v3Fixture from "@/storedPlan/versions/v3/fixture.json";
import v4Fixture from "@/storedPlan/versions/v4/fixture.json";
import { upgrade } from "@/storedPlan/versions/v4/upgrade";

describe("the upgrade to version 4", () => {
  test("turns version 3's fixture into exactly version 4's", () => {
    expect(upgrade.apply(v3Fixture)).toEqual(v4Fixture);
  });

  test("sets each person's balances last updated to the latest of their field months", () => {
    const yearMonth = (year: number, month: number) => ({ year, month });
    const upgraded = upgrade.apply({
      ...v3Fixture,
      positionUpdateMonths: {
        people: {
          // March 2026 is later than December 2025.
          first: {
            rrsp: { balance: yearMonth(2026, 3), roomLeft: yearMonth(2025, 1) },
            tfsa: {
              balance: yearMonth(2025, 12),
              roomLeft: yearMonth(2025, 1),
            },
            nonRegistered: {
              balance: yearMonth(2026, 1),
              bookValue: yearMonth(2025, 1),
            },
          },
          // Book value counts like any other field.
          second: {
            rrsp: {
              balance: yearMonth(2025, 11),
              roomLeft: yearMonth(2025, 1),
            },
            tfsa: { balance: yearMonth(2025, 6), roomLeft: yearMonth(2025, 1) },
            nonRegistered: {
              balance: yearMonth(2025, 7),
              bookValue: yearMonth(2026, 2),
            },
          },
        },
        mortgageBalance: null,
      },
    });
    expect(upgraded).toMatchObject({
      balancesLastUpdated: {
        people: {
          first: { year: 2026, month: 3 },
          second: { year: 2026, month: 2 },
        },
        mortgage: null,
      },
    });
    expect(upgraded).not.toHaveProperty("positionUpdateMonths");
  });

  test("leaves a plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
