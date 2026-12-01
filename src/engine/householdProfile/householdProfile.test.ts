import { describe, expect, expectTypeOf, test } from "vitest";
import {
  exampleProfileWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import {
  householdProfileSchema,
  type HouseholdProfile,
} from "@/engine/householdProfile/householdProfile";
import type { z } from "@/engine/zod";

// The fields a profile is refused on, as dotted paths.
const refusedFields = (profile: HouseholdProfile) =>
  householdProfileSchema
    .safeParse(profile)
    .error?.issues.map(({ path }) => path.join(".")) ?? [];

const balanceDate = { year: 2026, month: 9 };

describe("the household profile schema", () => {
  // tsc checks this, so the documented interface and the schema can't drift apart.
  test("parses to exactly the HouseholdProfile type", () => {
    expectTypeOf<
      z.infer<typeof householdProfileSchema>
    >().toEqualTypeOf<HouseholdProfile>();
  });
});

describe("numbers", () => {
  test.each([Number.NaN, Infinity, -Infinity])("keep out %s", (balance) => {
    const profile = exampleProfileWith({
      people: { first: { rrsp: { balance } } },
    });
    expect(refusedFields(profile)).toEqual(["people.first.rrsp.balance"]);
  });
});

describe("each person", () => {
  test("is 18 or older at the balance date", () => {
    const bornIn = (month: number) =>
      refusedFields(
        exampleProfileWith({
          balanceDate,
          people: { first: { born: { year: 2008, month } } },
        }),
      );
    expect(bornIn(9)).toEqual([]);
    expect(bornIn(10)).toEqual(["people.first.born"]);
  });

  test("reaches at most 120 in the balance date's year", () => {
    const bornIn = (year: number) =>
      refusedFields(
        exampleProfileWith({
          balanceDate,
          people: { first: { born: { year, month: 1 }, retired: true } },
        }),
      );
    // A death age is at most 120, and at least the age reached in the balance date's year.
    expect(bornIn(1906)).toEqual([]);
    expect(bornIn(1905)).toEqual(["people.first.born"]);
  });

  test("has lived abroad at most the years since turning 18", () => {
    const abroad = (yearsAbroad: number) =>
      refusedFields(
        exampleProfileWith({
          balanceDate,
          people: { second: { born: { year: 1987, month: 8 }, yearsAbroad } },
        }),
      );
    // 39 at the balance date.
    expect(abroad(21)).toEqual([]);
    expect(abroad(22)).toEqual(["people.second.yearsAbroad"]);
  });

  test("still working, reaches at most 69 in the balance date's year", () => {
    const bornIn = (year: number, retired: boolean) =>
      refusedFields(
        exampleProfileWith({
          balanceDate,
          people: { first: { born: { year, month: 12 }, retired } },
        }),
      );
    // Reaches 69 in 2026, so can still retire in 2027, the year they turn 70.
    expect(bornIn(1957, false)).toEqual([]);
    // Reaches 70 in 2026, so every retirement date from 2027 on is too late.
    expect(bornIn(1956, false)).toEqual(["people.first.retired"]);
    expect(bornIn(1956, true)).toEqual([]);
  });

  test("last bought employer shares no later than the balance date's year", () => {
    const boughtIn = (purchaseYear: number) =>
      refusedFields(
        exampleProfileWith({
          balanceDate,
          people: { first: { employerShares: { purchaseYear } } },
        }),
      );
    expect(boughtIn(2026)).toEqual([]);
    expect(boughtIn(2027)).toEqual([
      "people.first.employerShares.purchaseYear",
    ]);
  });
});

describe("the mortgage", () => {
  test("has a regular payment that covers a payment's interest", () => {
    const paying = (regularPayment: number) =>
      refusedFields(
        exampleProfileWith({
          mortgage: { ...fcacExampleMortgage, regularPayment },
        }),
      );
    expect(paying(1_343.9)).toEqual([]);
    // Less than a month's simple interest, $625.
    expect(paying(600)).toEqual(["mortgage.regularPayment"]);
  });

  test("has an interest rate above 0% and at most 25%", () => {
    // $10,000 a month covers the interest on $100,000 at any rate up to 25%.
    const atRate = (rate: number) =>
      refusedFields(
        exampleProfileWith({
          mortgage: {
            balance: 100_000,
            amountFirstBorrowed: 100_000,
            rate,
            regularPayment: 10_000,
          },
        }),
      );
    expect(atRate(0.25)).toEqual([]);
    expect(atRate(0.2501)).toEqual(["mortgage.rate"]);
    expect(atRate(0)).toEqual(["mortgage.rate"]);
  });

  test("is in a term that hasn't ended and ends within 10 years", () => {
    const termEnds = (year: number, month: number) =>
      refusedFields(
        exampleProfileWith({
          balanceDate,
          mortgage: { termEnd: { year, month } },
        }),
      );
    expect(termEnds(2026, 9)).toEqual([]);
    expect(termEnds(2026, 8)).toEqual(["mortgage.termEnd"]);
    expect(termEnds(2036, 9)).toEqual([]);
    expect(termEnds(2036, 10)).toEqual(["mortgage.termEnd"]);
  });

  test("was first borrowed as at least the balance owed", () => {
    const firstBorrowed = (amountFirstBorrowed: number) =>
      refusedFields(
        exampleProfileWith({
          mortgage: { balance: 385_000, amountFirstBorrowed },
        }),
      );
    expect(firstBorrowed(385_000)).toEqual([]);
    expect(firstBorrowed(384_999)).toEqual(["mortgage.amountFirstBorrowed"]);
  });
});
