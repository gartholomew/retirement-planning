import { describe, expect, expectTypeOf, test } from "vitest";
import { exampleProfileWith } from "@/engine/exampleHousehold.helpers.test";
import {
  householdProfileSchema,
  type HouseholdProfile,
} from "@/engine/householdProfile/householdProfile";
import type { z } from "@/engine/zod";

describe("the household profile schema", () => {
  // tsc checks this, so the documented interface and the schema can't drift apart.
  test("parses to exactly the HouseholdProfile type", () => {
    expectTypeOf<
      z.infer<typeof householdProfileSchema>
    >().toEqualTypeOf<HouseholdProfile>();
  });

  test("refuses what the household profile's rules across fields refuse", () => {
    const profile = exampleProfileWith({
      mortgage: { balance: 385_000, amountFirstBorrowed: 384_999 },
    });
    expect(
      householdProfileSchema.safeParse(profile).error?.issues,
    ).toMatchObject([
      { code: "custom", path: ["mortgage", "amountFirstBorrowed"] },
    ]);
  });
});

describe("numbers", () => {
  test.each([Number.NaN, Infinity, -Infinity])("keep out %s", (balance) => {
    const profile = exampleProfileWith({
      people: { first: { rrsp: { balance } } },
    });
    expect(
      householdProfileSchema.safeParse(profile).error?.issues,
    ).toMatchObject([
      {
        code: "invalid_type",
        expected: "number",
        path: ["people", "first", "rrsp", "balance"],
      },
    ]);
  });
});

describe("the mortgage", () => {
  test("has an interest rate above 0% and at most 25%", () => {
    // $10,000 a month covers the interest on $100,000 at any rate up to 25%.
    const issuesAtRate = (rate: number) =>
      householdProfileSchema.safeParse(
        exampleProfileWith({
          mortgage: {
            balance: 100_000,
            amountFirstBorrowed: 100_000,
            rate,
            regularPayment: 10_000,
          },
        }),
      ).error?.issues;
    expect(issuesAtRate(0.25)).toBeUndefined();
    expect(issuesAtRate(0.2501)).toMatchObject([
      {
        code: "too_big",
        maximum: 0.25,
        inclusive: true,
        path: ["mortgage", "rate"],
      },
    ]);
    expect(issuesAtRate(0)).toMatchObject([
      {
        code: "too_small",
        minimum: 0,
        inclusive: false,
        path: ["mortgage", "rate"],
      },
    ]);
  });
});
