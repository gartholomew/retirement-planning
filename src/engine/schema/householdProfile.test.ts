import { expect, test } from "vitest";
import {
  householdProfileSchema,
  type HouseholdProfile,
} from "@/engine/schema/householdProfile";
import {
  fcacMortgage,
  mortgageWith,
  profileWith,
} from "@/engine/testHouseholds";

// The fields a profile is refused on, as dotted paths.
const refusedFields = (profile: HouseholdProfile) =>
  householdProfileSchema
    .safeParse(profile)
    .error?.issues.map(({ path }) => path.join(".")) ?? [];

const balanceDate = { year: 2026, month: 9 };

test("numbers keep out NaN and Infinity", () => {
  for (const balance of [Number.NaN, Infinity, -Infinity]) {
    const profile = profileWith({
      first: { rrsp: { balance, roomLeft: 0 } },
    });
    expect(refusedFields(profile)).toEqual(["people.first.rrsp.balance"]);
  }
});

test("each person is 18 or older at the balance date", () => {
  const bornIn = (month: number) =>
    refusedFields(
      profileWith({ balanceDate, first: { born: { year: 2008, month } } }),
    );
  expect(bornIn(9)).toEqual([]);
  expect(bornIn(10)).toEqual(["people.first.born"]);
});

test("years abroad are at most the years since turning 18", () => {
  const abroad = (yearsAbroad: number) =>
    refusedFields(
      profileWith({
        balanceDate,
        second: { born: { year: 1987, month: 8 }, yearsAbroad },
      }),
    );
  // 39 at the balance date.
  expect(abroad(21)).toEqual([]);
  expect(abroad(22)).toEqual(["people.second.yearsAbroad"]);
});

test("the most recent share purchase isn't in the future", () => {
  const boughtIn = (purchaseYear: number) =>
    refusedFields(
      profileWith({ balanceDate, first: { employerShares: { purchaseYear } } }),
    );
  expect(boughtIn(2026)).toEqual([]);
  expect(boughtIn(2027)).toEqual(["people.first.employerShares.purchaseYear"]);
});

test("a regular payment must cover a payment's interest", () => {
  const paying = (regularPayment: number) =>
    refusedFields(
      profileWith({ mortgage: { ...fcacMortgage, regularPayment } }),
    );
  expect(paying(1_343.9)).toEqual([]);
  // Less than a month's simple interest, $625.
  expect(paying(600)).toEqual(["mortgage.regularPayment"]);
});

test("the interest rate is above 0% and at most 25%", () => {
  // $10,000 a month covers the interest on $100,000 at any rate up to 25%.
  const atRate = (rate: number) =>
    refusedFields(
      profileWith({
        mortgage: mortgageWith({
          balance: 100_000,
          amountFirstBorrowed: 100_000,
          rate,
          regularPayment: 10_000,
        }),
      }),
    );
  expect(atRate(0.25)).toEqual([]);
  expect(atRate(0.2501)).toEqual(["mortgage.rate"]);
  expect(atRate(0)).toEqual(["mortgage.rate"]);
});

test("the current term hasn't ended and ends within 10 years", () => {
  const termEnds = (year: number, month: number) =>
    refusedFields(
      profileWith({
        balanceDate,
        mortgage: mortgageWith({ termEnd: { year, month } }),
      }),
    );
  expect(termEnds(2026, 9)).toEqual([]);
  expect(termEnds(2026, 8)).toEqual(["mortgage.termEnd"]);
  expect(termEnds(2036, 9)).toEqual([]);
  expect(termEnds(2036, 10)).toEqual(["mortgage.termEnd"]);
});

test("the amount first borrowed is at least the balance owed", () => {
  const firstBorrowed = (amountFirstBorrowed: number) =>
    refusedFields(
      profileWith({
        mortgage: mortgageWith({ balance: 385_000, amountFirstBorrowed }),
      }),
    );
  expect(firstBorrowed(385_000)).toEqual([]);
  expect(firstBorrowed(384_999)).toEqual(["mortgage.amountFirstBorrowed"]);
});
