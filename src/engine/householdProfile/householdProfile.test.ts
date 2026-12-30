import { describe, expect, expectTypeOf, test } from "vitest";
import { exampleHouseholdProfileWith } from "@/engine/exampleHousehold.helpers.test";
import {
  householdDraftSchema,
  householdProfileSchema,
  type HouseholdDraft,
  type HouseholdProfile,
} from "@/engine/householdProfile/householdProfile";
import type { z } from "@/engine/zod";

// tsc checks these, so the documented types and the schemas can't drift apart.
describe("the household profile schema", () => {
  test("parses to exactly the HouseholdProfile type", () => {
    expectTypeOf<
      z.infer<typeof householdProfileSchema>
    >().toEqualTypeOf<HouseholdProfile>();
  });
});

describe("the household draft schema", () => {
  test("parses to exactly the HouseholdDraft type", () => {
    expectTypeOf<
      z.infer<typeof householdDraftSchema>
    >().toEqualTypeOf<HouseholdDraft>();
  });
});

describe("numbers", () => {
  test.each([Number.NaN, Infinity, -Infinity])("keep out %s", (balance) => {
    const householdProfile = exampleHouseholdProfileWith({
      people: { partnerA: { rrsp: { balance } } },
    });
    expect(
      householdProfileSchema.safeParse(householdProfile).error?.issues,
    ).toMatchObject([
      {
        code: "invalid_type",
        expected: "number",
        path: ["people", "partnerA", "rrsp", "balance"],
      },
    ]);
  });
});

describe("the mortgage", () => {
  test("has an interest rate above 0% and at most 25%", () => {
    // $10,000 a month covers the interest on $100,000 at any rate up to 25%.
    const issuesAtRate = (rate: number) =>
      householdProfileSchema.safeParse(
        exampleHouseholdProfileWith({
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
