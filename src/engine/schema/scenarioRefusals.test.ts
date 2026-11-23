import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import type { Partner } from "@/engine/schema/partners";
import type { Headline, Scenario } from "@/engine/schema/scenario";
import { scenarioRefusals } from "@/engine/schema/scenarioRefusals";

// The fields a scenario is refused on, as dotted paths.
const refusedFields = (profile: HouseholdProfile, scenario: Scenario) =>
  scenarioRefusals(profile, scenario).map(({ path }) => path.join("."));

const balanceDate = { year: 2026, month: 9 };
const decemberBalanceDate = { year: 2026, month: 12 };

describe("the headline", () => {
  test("isn't the earliest retirement date when both are retired", () => {
    const bothRetired = exampleProfileWith({
      people: { first: { retired: true }, second: { retired: true } },
    });
    const solvingFor = (headline: Headline | null) =>
      refusedFields(
        bothRetired,
        exampleScenarioWith({
          headline,
          people: {
            first: { plannedRetirementYear: null },
            second: { plannedRetirementYear: null },
          },
        }),
      );
    expect(solvingFor("sustainableSpending")).toEqual([]);
    expect(solvingFor(null)).toEqual([]);
    expect(solvingFor("earliestRetirementDate")).toEqual(["headline"]);
  });

  test("can be the earliest retirement date when one is still working", () => {
    const secondWorking = exampleProfileWith({
      balanceDate,
      people: {
        first: { retired: true },
        second: { retired: false, born: { year: 1987, month: 8 } },
      },
    });
    const datingSecond = exampleScenarioWith({
      headline: "earliestRetirementDate",
      people: {
        first: { plannedRetirementYear: null },
        second: { plannedRetirementYear: 2052 },
      },
    });
    expect(refusedFields(secondWorking, datingSecond)).toEqual([]);
  });
});

describe("a planned retirement year", () => {
  test("for someone working, is from the year after the balance date to the year they turn 70", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { retired: false, born: { year: 1985, month: 3 } } },
    });
    const retiringIn = (plannedRetirementYear: number | null) =>
      scenarioRefusals(
        profile,
        exampleScenarioWith({ people: { first: { plannedRetirementYear } } }),
      ).map(({ path, message }) => `${path.join(".")}: ${message}`);
    expect(retiringIn(2027)).toEqual([]);
    // Turns 70: born 1985.
    expect(retiringIn(2055)).toEqual([]);
    const refused = ["people.first.plannedRetirementYear: From 2027 to 2055"];
    expect(retiringIn(2026)).toEqual(refused);
    expect(retiringIn(2056)).toEqual(refused);
    expect(retiringIn(null)).toEqual(refused);
  });

  test("for someone already retired, is none", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: true } },
    });
    const retiredWith = (plannedRetirementYear: number | null) =>
      refusedFields(
        profile,
        exampleScenarioWith({ people: { first: { plannedRetirementYear } } }),
      );
    expect(retiredWith(null)).toEqual([]);
    expect(retiredWith(2030)).toEqual(["people.first.plannedRetirementYear"]);
  });
});

describe("a death age", () => {
  test("is from the age reached in the balance date's year to 120", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { born: { year: 1985, month: 3 } } },
    });
    const dyingAt = (age: number) =>
      refusedFields(
        profile,
        exampleScenarioWith({ assumptions: { deathAges: { first: age } } }),
      );
    // Reaches 41 in 2026.
    expect(dyingAt(41)).toEqual([]);
    expect(dyingAt(40)).toEqual(["assumptions.deathAges.first"]);
    expect(dyingAt(120)).toEqual([]);
    expect(dyingAt(121)).toEqual(["assumptions.deathAges.first"]);
  });
});

describe("an equity payout", () => {
  const paying = (holder: Partner, year: number) =>
    exampleScenarioWith({
      assumptions: { deathAges: { first: 95 } },
      equityPayout: { holder, year, amount: 200_000 },
    });

  test("is a shareholder's, from the balance date's year to the year of their death", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: {
          born: { year: 1985, month: 3 },
          employerShares: { purchaseYear: 2023 },
        },
        second: { employerShares: null },
      },
    });
    const payout = (holder: Partner, year: number) =>
      refusedFields(profile, paying(holder, year));
    expect(payout("first", 2026)).toEqual([]);
    expect(payout("first", 2025)).toEqual(["equityPayout.year"]);
    // Dies at 95: born 1985.
    expect(payout("first", 2080)).toEqual([]);
    expect(payout("first", 2081)).toEqual(["equityPayout.year"]);
    expect(payout("second", 2030)).toEqual(["equityPayout.holder"]);
  });

  test("starts the next year when the balance date is in December, whose period is empty", () => {
    const profile = exampleProfileWith({
      balanceDate: decemberBalanceDate,
      people: { first: { employerShares: { purchaseYear: 2023 } } },
    });
    expect(refusedFields(profile, paying("first", 2027))).toEqual([]);
    expect(refusedFields(profile, paying("first", 2026))).toEqual([
      "equityPayout.year",
    ]);
  });
});

describe("mortgage prepayments", () => {
  const prepayingIn = (...years: number[]) =>
    exampleScenarioWith({
      mortgagePrepayments: years.map((year) => ({ year, amount: 10_000 })),
    });
  const profile = exampleProfileWith({
    balanceDate,
    mortgage: fcacExampleMortgage,
  });

  test("need a mortgage", () => {
    expect(
      refusedFields(exampleProfileWith({ mortgage: null }), prepayingIn(2027)),
    ).toEqual(["mortgagePrepayments"]);
  });

  test("start the year after the balance date's", () => {
    expect(refusedFields(profile, prepayingIn(2027))).toEqual([]);
    expect(refusedFields(profile, prepayingIn(2026))).toEqual([
      "mortgagePrepayments.0.year",
    ]);
  });

  test("come one a year", () => {
    expect(refusedFields(profile, prepayingIn(2027, 2028))).toEqual([]);
    expect(refusedFields(profile, prepayingIn(2028, 2028))).toEqual([
      "mortgagePrepayments.1.year",
    ]);
  });

  test("end in the year the mortgage is paid off at its current payment", () => {
    // FCAC's example's 300th monthly payment, counting from September 2026, falls in September 2051.
    expect(refusedFields(profile, prepayingIn(2051))).toEqual([]);
    expect(refusedFields(profile, prepayingIn(2052))).toEqual([
      "mortgagePrepayments.0.year",
    ]);
  });
});

describe("a one-time cost", () => {
  const costIn = (year: number) =>
    exampleScenarioWith({
      assumptions: { deathAges: { first: 95, second: 97 } },
      oneTimeCosts: [{ year, label: "Roof", amount: 25_000 }],
    });

  test("falls from the balance date's year to the year of the last death", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: { born: { year: 1985, month: 3 } },
        second: { born: { year: 1987, month: 8 } },
      },
    });
    expect(refusedFields(profile, costIn(2026))).toEqual([]);
    expect(refusedFields(profile, costIn(2025))).toEqual([
      "oneTimeCosts.0.year",
    ]);
    // The second dies last, at 97: born 1987.
    expect(refusedFields(profile, costIn(2084))).toEqual([]);
    expect(refusedFields(profile, costIn(2085))).toEqual([
      "oneTimeCosts.0.year",
    ]);
  });

  test("starts the next year when the balance date is in December, whose period is empty", () => {
    const profile = exampleProfileWith({ balanceDate: decemberBalanceDate });
    expect(refusedFields(profile, costIn(2027))).toEqual([]);
    expect(refusedFields(profile, costIn(2026))).toEqual([
      "oneTimeCosts.0.year",
    ]);
  });
});
