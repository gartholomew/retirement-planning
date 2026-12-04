import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import { householdProfileRefusals } from "@/engine/householdProfile/householdProfileRefusals";

const balanceDate = { year: 2026, month: 9 };

describe("a value the household profile schema refuses", () => {
  test("is among the household profile's refusals", () => {
    const profile = exampleProfileWith({
      people: { first: { tfsa: { balance: -1 } } },
    });
    // The schema wants each balance at $0 or more.
    expect(householdProfileRefusals(profile)).toEqual([
      {
        path: ["people", "first", "tfsa", "balance"],
        reason: { kind: "belowMinimum", minimum: 0 },
      },
    ]);
  });

  test("doesn't hide a value a cross-field rule refuses", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { name: "", born: { year: 2008, month: 10 } } },
    });
    // The schema wants a name that isn't blank. Born October 2008, they turn 18 the month after the balance date's.
    expect(householdProfileRefusals(profile)).toEqual([
      { path: ["people", "first", "name"], reason: { kind: "malformed" } },
      { path: ["people", "first", "born"], reason: { kind: "under18" } },
    ]);
  });
});

describe("each person", () => {
  test("is 18 or older at the balance date", () => {
    const bornIn = (month: number) =>
      householdProfileRefusals(
        exampleProfileWith({
          balanceDate,
          people: { first: { born: { year: 2008, month }, yearsAbroad: 0 } },
        }),
      );
    // Born September 2008, they turn 18 in the balance date's month.
    expect(bornIn(9)).toEqual([]);
    expect(bornIn(10)).toEqual([
      { path: ["people", "first", "born"], reason: { kind: "under18" } },
    ]);
  });

  test("reaches at most 120 in the balance date's year", () => {
    const bornIn = (year: number) =>
      householdProfileRefusals(
        exampleProfileWith({
          balanceDate,
          people: { first: { born: { year, month: 1 }, retired: true } },
        }),
      );
    // A death age is at most 120, and at least the age reached in the balance date's year.
    expect(bornIn(1906)).toEqual([]);
    expect(bornIn(1905)).toEqual([
      { path: ["people", "first", "born"], reason: { kind: "noDeathAgeLeft" } },
    ]);
  });

  test("has lived abroad at most the years since turning 18", () => {
    const abroad = (yearsAbroad: number) =>
      householdProfileRefusals(
        exampleProfileWith({
          balanceDate,
          people: { second: { born: { year: 1987, month: 8 }, yearsAbroad } },
        }),
      );
    // 39 at the balance date.
    expect(abroad(21)).toEqual([]);
    expect(abroad(22)).toEqual([
      {
        path: ["people", "second", "yearsAbroad"],
        reason: { kind: "tooManyYearsAbroad", yearsSince18: 21 },
      },
    ]);
  });

  test("still working, reaches at most 69 in the balance date's year", () => {
    const bornIn = (year: number, retired: boolean) =>
      householdProfileRefusals(
        exampleProfileWith({
          balanceDate,
          people: { first: { born: { year, month: 12 }, retired } },
        }),
      );
    // Reaches 69 in 2026, so can still retire in 2027, the year they turn 70.
    expect(bornIn(1957, false)).toEqual([]);
    // Reaches 70 in 2026, so every retirement date from 2027 on is too late.
    expect(bornIn(1956, false)).toEqual([
      {
        path: ["people", "first", "retired"],
        reason: { kind: "noRetirementDateLeft" },
      },
    ]);
    expect(bornIn(1956, true)).toEqual([]);
  });

  test("last bought employer shares no later than the balance date's year", () => {
    const boughtIn = (purchaseYear: number) =>
      householdProfileRefusals(
        exampleProfileWith({
          balanceDate,
          people: { first: { employerShares: { purchaseYear } } },
        }),
      );
    expect(boughtIn(2026)).toEqual([]);
    expect(boughtIn(2027)).toEqual([
      {
        path: ["people", "first", "employerShares", "purchaseYear"],
        reason: { kind: "purchasedAfterBalanceDate" },
      },
    ]);
  });
});

describe("the mortgage", () => {
  test("has a regular payment that covers a payment's interest", () => {
    const paying = (regularPayment: number) =>
      householdProfileRefusals(
        exampleProfileWith({
          mortgage: { ...fcacExampleMortgage, regularPayment },
        }),
      );
    expect(paying(1_343.9)).toEqual([]);
    // Less than a month's simple interest, $625.
    expect(paying(600)).toEqual([
      {
        path: ["mortgage", "regularPayment"],
        reason: { kind: "interestNotCovered" },
      },
    ]);
  });

  const termEnds = (year: number, month: number) =>
    householdProfileRefusals(
      exampleProfileWith({
        balanceDate,
        mortgage: { termEnd: { year, month } },
      }),
    );

  test("is in a term that hasn't ended", () => {
    expect(termEnds(2026, 9)).toEqual([]);
    expect(termEnds(2026, 8)).toEqual([
      { path: ["mortgage", "termEnd"], reason: { kind: "termEnded" } },
    ]);
  });

  test("is in a term that ends within 10 years", () => {
    // September 2036 is 120 months after the balance date.
    expect(termEnds(2036, 9)).toEqual([]);
    expect(termEnds(2036, 10)).toEqual([
      { path: ["mortgage", "termEnd"], reason: { kind: "termOver10Years" } },
    ]);
  });

  test("was first borrowed as at least the balance owed", () => {
    const firstBorrowed = (amountFirstBorrowed: number) =>
      householdProfileRefusals(
        exampleProfileWith({
          mortgage: { balance: 385_000, amountFirstBorrowed },
        }),
      );
    expect(firstBorrowed(385_000)).toEqual([]);
    expect(firstBorrowed(384_999)).toEqual([
      {
        path: ["mortgage", "amountFirstBorrowed"],
        reason: { kind: "firstBorrowedBelowBalance" },
      },
    ]);
  });
});
