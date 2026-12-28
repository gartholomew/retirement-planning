import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  fcacExampleMortgage,
  withFacts,
} from "@/engine/exampleHousehold.helpers.test";
import { householdDraftCheck } from "@/engine/householdProfile/householdDraftCheck";
import type { HouseholdDraft } from "@/engine/householdProfile/householdProfile";

const balanceDate = { year: 2026, month: 9 };

type DraftFacts = Parameters<typeof withFacts<HouseholdDraft>>[1];

/** The check of the example household's profile as a draft with these facts, at `balanceDate`. */
const checkWith = (facts: DraftFacts) => {
  const { balanceDate: _, ...exampleDraft } = exampleProfileWith();
  return householdDraftCheck(
    withFacts<HouseholdDraft>(exampleDraft, facts),
    balanceDate,
  );
};

const refusalsWith = (facts: DraftFacts) => checkWith(facts).refusals;

const missingBirthMonth = {
  path: "people.first.born",
  reason: { kind: "missing", field: "born" },
};

describe("a blank field", () => {
  test("counts as 0 if it's a balance, stated contribution room, uncounted contributions, a book value or years abroad", () => {
    const { refusals, householdProfile } = checkWith({
      people: {
        first: {
          yearsAbroad: null,
          rrsp: {
            statedContributionRoom: null,
            uncountedContributions: null,
          },
          nonRegistered: { balance: null, bookValue: null },
        },
      },
    });
    expect(refusals).toEqual([]);
    expect(householdProfile?.people.first).toMatchObject({
      yearsAbroad: 0,
      rrsp: { statedContributionRoom: 0, uncountedContributions: 0 },
      nonRegistered: { balance: 0, bookValue: 0 },
    });
  });

  test("leaves the filled fields beside it as they are", () => {
    const { householdProfile } = checkWith({
      people: {
        first: { tfsa: { balance: 50_000, uncountedContributions: null } },
      },
    });
    expect(householdProfile?.people.first.tfsa.balance).toBe(50_000);
  });

  test("is missing if the planner needs it before results", () => {
    expect(checkWith({ people: { first: { born: null } } })).toEqual({
      refusals: [missingBirthMonth],
      householdProfile: null,
    });
  });

  test("is missing as a name of only spaces", () => {
    expect(refusalsWith({ people: { first: { name: " " } } })).toEqual([
      {
        path: "people.first.name",
        reason: { kind: "missing", field: "name" },
      },
    ]);
  });

  test("is missing as pay only while working", () => {
    const blankPay = (retired: boolean) =>
      checkWith({ people: { first: { retired, pay: null } } });
    expect(blankPay(false).refusals).toEqual([
      {
        path: "people.first.pay",
        reason: { kind: "missing", field: "pay" },
      },
    ]);
    // For someone retired, blank means no part-time pay.
    expect(blankPay(true).refusals).toEqual([]);
    expect(blankPay(true).householdProfile?.people.first.pay).toBe(0);
  });

  test("is missing as an employer shares purchase year", () => {
    expect(
      refusalsWith({
        people: { first: { employerShares: { purchaseYear: null } } },
      }),
    ).toEqual([
      {
        path: "people.first.employerShares.purchaseYear",
        reason: { kind: "missing", field: "employerShares.purchaseYear" },
      },
    ]);
  });

  test.each([
    "balance",
    "rate",
    "regularPayment",
    "paymentsPerYear",
    "termEnd",
    "amountFirstBorrowed",
  ] as const)("is missing as a mortgage's %s", (field) => {
    expect(refusalsWith({ mortgage: { [field]: null } })).toEqual([
      {
        path: `mortgage.${field}`,
        reason: { kind: "missing", field: `mortgage.${field}` },
      },
    ]);
  });
});

describe("the household profile", () => {
  test("is null while an entered value is refused", () => {
    expect(
      checkWith({ people: { first: { pay: -1 } } }).householdProfile,
    ).toBeNull();
  });
});

describe("a rule", () => {
  test("waits for a blank birth month", () => {
    const abroad = (born: { year: number; month: number } | null) =>
      refusalsWith({ people: { first: { born, yearsAbroad: 25 } } });
    expect(abroad(null)).toEqual([missingBirthMonth]);
    // 26 at the balance date.
    expect(abroad({ year: 2000, month: 1 })).toEqual([
      {
        path: "people.first.yearsAbroad",
        reason: { kind: "tooManyYearsAbroad", yearsSince18: 8 },
      },
    ]);
  });

  test("waits only for its own person's birth month", () => {
    expect(
      refusalsWith({
        people: {
          first: { born: null },
          second: { born: { year: 1982, month: 8 }, yearsAbroad: 30 },
        },
        // The household's spending is $0 or more.
        spendingWhileWorking: -1,
      }),
    ).toEqual([
      missingBirthMonth,
      {
        path: "spendingWhileWorking",
        reason: { kind: "belowMinimum", minimum: 0 },
      },
      // 44 at the balance date.
      {
        path: "people.second.yearsAbroad",
        reason: { kind: "tooManyYearsAbroad", yearsSince18: 26 },
      },
    ]);
  });

  test("that doesn't read a blank value runs without it", () => {
    expect(
      refusalsWith({
        people: {
          first: { born: null, employerShares: { purchaseYear: 2027 } },
        },
      }),
    ).toEqual([
      missingBirthMonth,
      {
        path: "people.first.employerShares.purchaseYear",
        reason: { kind: "purchasedAfterBalanceDate" },
      },
    ]);
  });

  test("waits for a mortgage's blank payment frequency", () => {
    const paying = (paymentsPerYear: 12 | null) =>
      refusalsWith({
        mortgage: {
          ...fcacExampleMortgage,
          regularPayment: 600,
          paymentsPerYear,
        },
      });
    expect(paying(null)).toEqual([
      {
        path: "mortgage.paymentsPerYear",
        reason: { kind: "missing", field: "mortgage.paymentsPerYear" },
      },
    ]);
    // Less than a month's simple interest, $625.
    expect(paying(12)).toEqual([
      {
        path: "mortgage.regularPayment",
        reason: { kind: "interestNotCovered" },
      },
    ]);
  });
});

describe("a value the household draft schema refuses", () => {
  test("is among the household draft's refusals", () => {
    // The schema wants each balance at $0 or more.
    expect(
      refusalsWith({ people: { first: { tfsa: { balance: -1 } } } }),
    ).toEqual([
      {
        path: "people.first.tfsa.balance",
        reason: { kind: "belowMinimum", minimum: 0 },
      },
    ]);
  });

  test("is refused as its whole month when it's part of one", () => {
    // The schema wants a month's month from 1 to 12.
    expect(
      refusalsWith({ mortgage: { termEnd: { year: 2030, month: 13 } } }),
    ).toEqual([{ path: "mortgage.termEnd", reason: { kind: "malformed" } }]);
  });

  test("doesn't hide a value a cross-field rule refuses", () => {
    // The schema wants pay at $0 or more. Born October 2008, they turn 18 the month after the balance date's.
    expect(
      refusalsWith({
        people: {
          first: {
            pay: -1,
            born: { year: 2008, month: 10 },
            tfsa: { statedContributionRoom: 0 },
          },
        },
      }),
    ).toEqual([
      {
        path: "people.first.pay",
        reason: { kind: "belowMinimum", minimum: 0 },
      },
      { path: "people.first.born", reason: { kind: "under18" } },
    ]);
  });
});

describe("each person", () => {
  test("is 18 or older at the balance date", () => {
    const bornIn = (month: number) =>
      refusalsWith({
        people: {
          first: {
            born: { year: 2008, month },
            yearsAbroad: 0,
            tfsa: { statedContributionRoom: 0 },
          },
        },
      });
    // Born September 2008, they turn 18 in the balance date's month.
    expect(bornIn(9)).toEqual([]);
    expect(bornIn(10)).toEqual([
      { path: "people.first.born", reason: { kind: "under18" } },
    ]);
  });

  test("reaches at most 120 in the balance date's year", () => {
    const bornIn = (year: number) =>
      refusalsWith({
        people: { first: { born: { year, month: 1 }, retired: true } },
      });
    // A death age is at most 120, and at least the age reached in the balance date's year.
    expect(bornIn(1906)).toEqual([]);
    expect(bornIn(1905)).toEqual([
      { path: "people.first.born", reason: { kind: "noDeathAgeLeft" } },
    ]);
  });

  test("has lived abroad at most the years since turning 18", () => {
    const abroad = (yearsAbroad: number) =>
      refusalsWith({
        people: { second: { born: { year: 1987, month: 8 }, yearsAbroad } },
      });
    // 39 at the balance date.
    expect(abroad(21)).toEqual([]);
    expect(abroad(22)).toEqual([
      {
        path: "people.second.yearsAbroad",
        reason: { kind: "tooManyYearsAbroad", yearsSince18: 21 },
      },
    ]);
  });

  test("has no flagged earnings table row", () => {
    const pasted = (cppEarningsTable: string) =>
      refusalsWith({ people: { second: { cppEarningsTable } } });
    // The row for 2026, the balance date's year, is ignored.
    expect(pasted("2018 33000\n2026 20k")).toEqual([]);
    expect(pasted("2018 33k\n2026 20k")).toEqual([
      {
        path: "people.second.cppEarningsTable",
        reason: { kind: "flaggedEarningsTableRows" },
      },
    ]);
  });

  test("still working, reaches at most 69 in the balance date's year", () => {
    const bornIn = (year: number, retired: boolean) =>
      refusalsWith({
        people: { first: { born: { year, month: 12 }, retired } },
      });
    // Reaches 69 in 2026, so can still retire in 2027, the year they turn 70.
    expect(bornIn(1957, false)).toEqual([]);
    // Reaches 70 in 2026, so every retirement date from 2027 on is too late.
    expect(bornIn(1956, false)).toEqual([
      {
        path: "people.first.retired",
        reason: { kind: "noRetirementDateLeft" },
      },
    ]);
    expect(bornIn(1956, true)).toEqual([]);
  });

  // ITA s.207.01(1) "unused TFSA contribution room" (a) and (b) C, 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
  // Each figure adds up the TFSA dollar limits in CRA's table: https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
  test.each([
    // Turned 18 in 2003, before the first TFSA dollar limit, 2009's.
    ["2009", { year: 1985, month: 3 }, 109_000],
    // Turned 18 in the last month of 2018, which still gives them all of 2018's TFSA dollar limit.
    ["the year they turned 18", { year: 2000, month: 12 }, 57_000],
  ])(
    "has at most the stated TFSA contribution room the TFSA dollar limits since %s add up to",
    (_, born, totalTfsaDollarLimit) => {
      const refusalsWithStatedContributionRoom = (
        statedContributionRoom: number,
      ) =>
        refusalsWith({
          people: {
            first: { born, yearsAbroad: 0, tfsa: { statedContributionRoom } },
          },
        });
      expect(refusalsWithStatedContributionRoom(totalTfsaDollarLimit)).toEqual(
        [],
      );
      expect(
        refusalsWithStatedContributionRoom(totalTfsaDollarLimit + 1),
      ).toEqual([
        {
          path: "people.first.tfsa.statedContributionRoom",
          reason: {
            kind: "aboveTotalTfsaDollarLimit",
            totalTfsaDollarLimit,
          },
        },
      ]);
    },
  );

  test("can have contributed more than their contribution room", () => {
    const overcontributed = {
      statedContributionRoom: 5_000,
      uncountedContributions: 7_000,
    };
    expect(
      refusalsWith({
        people: { first: { rrsp: overcontributed, tfsa: overcontributed } },
      }),
    ).toEqual([]);
  });

  test("last bought employer shares from the year they were born to the balance date's year", () => {
    const boughtIn = (purchaseYear: number) =>
      refusalsWith({
        people: {
          first: {
            born: { year: 1985, month: 3 },
            employerShares: { purchaseYear },
          },
        },
      });
    expect(boughtIn(1984)).toEqual([
      {
        path: "people.first.employerShares.purchaseYear",
        reason: { kind: "purchasedBeforeBirth" },
      },
    ]);
    expect(boughtIn(1985)).toEqual([]);
    expect(boughtIn(2026)).toEqual([]);
    expect(boughtIn(2027)).toEqual([
      {
        path: "people.first.employerShares.purchaseYear",
        reason: { kind: "purchasedAfterBalanceDate" },
      },
    ]);
  });
});

describe("the mortgage", () => {
  test("has a regular payment that covers a payment's interest", () => {
    const paying = (regularPayment: number) =>
      refusalsWith({ mortgage: { ...fcacExampleMortgage, regularPayment } });
    expect(paying(1_343.9)).toEqual([]);
    // Less than a month's simple interest, $625.
    expect(paying(600)).toEqual([
      {
        path: "mortgage.regularPayment",
        reason: { kind: "interestNotCovered" },
      },
    ]);
  });

  const termEnds = (year: number, month: number) =>
    refusalsWith({ mortgage: { termEnd: { year, month } } });

  test("is in a term that hasn't ended", () => {
    expect(termEnds(2026, 9)).toEqual([]);
    expect(termEnds(2026, 8)).toEqual([
      { path: "mortgage.termEnd", reason: { kind: "termEnded" } },
    ]);
  });

  test("is in a term that ends within 10 years", () => {
    // September 2036 is 120 months after the balance date.
    expect(termEnds(2036, 9)).toEqual([]);
    expect(termEnds(2036, 10)).toEqual([
      { path: "mortgage.termEnd", reason: { kind: "termOver10Years" } },
    ]);
  });

  test("was first borrowed as at least the balance owed", () => {
    const firstBorrowed = (amountFirstBorrowed: number) =>
      refusalsWith({ mortgage: { balance: 385_000, amountFirstBorrowed } });
    expect(firstBorrowed(385_000)).toEqual([]);
    expect(firstBorrowed(384_999)).toEqual([
      {
        path: "mortgage.amountFirstBorrowed",
        reason: { kind: "firstBorrowedBelowBalance" },
      },
    ]);
  });
});
