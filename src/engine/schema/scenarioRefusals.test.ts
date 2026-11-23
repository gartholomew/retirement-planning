import { expect, test } from "vitest";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import type { Partner } from "@/engine/schema/partners";
import type { Headline, Scenario } from "@/engine/schema/scenario";
import { scenarioRefusals } from "@/engine/schema/scenarioRefusals";
import {
  fcacMortgage,
  profileWith,
  scenarioWith,
} from "@/engine/testHouseholds";

// The fields a scenario is refused on, as dotted paths.
const refusedFields = (profile: HouseholdProfile, scenario: Scenario) =>
  scenarioRefusals(profile, scenario).map(({ path }) => path.join("."));

const balanceDate = { year: 2026, month: 9 };

test("with both retired there's no retirement date to solve for", () => {
  const noRetirementYears = {
    first: { retirementYear: null },
    second: { retirementYear: null },
  };
  const bothRetired = profileWith({
    first: { retired: true },
    second: { retired: true },
  });
  const solvingBothRetired = (headline: Headline | null) =>
    refusedFields(
      bothRetired,
      scenarioWith({ ...noRetirementYears, headline }),
    );
  expect(solvingBothRetired("sustainableSpending")).toEqual([]);
  expect(solvingBothRetired(null)).toEqual([]);
  expect(solvingBothRetired("earliestRetirementDate")).toEqual(["headline"]);

  const secondWorking = profileWith({
    balanceDate,
    first: { retired: true },
    second: { retired: false, born: { year: 1987, month: 8 } },
  });
  const datingSecond = scenarioWith({
    headline: "earliestRetirementDate",
    first: { retirementYear: null },
    second: { retirementYear: 2052 },
  });
  expect(refusedFields(secondWorking, datingSecond)).toEqual([]);
});

test("a working person retires from the year after the balance date to the year they turn 70", () => {
  const profile = profileWith({
    balanceDate,
    first: { retired: false, born: { year: 1985, month: 3 } },
  });
  const retiringIn = (retirementYear: number | null) =>
    scenarioRefusals(profile, scenarioWith({ first: { retirementYear } }));
  expect(retiringIn(2027)).toEqual([]);
  // Turns 70: born 1985.
  expect(retiringIn(2055)).toEqual([]);
  const refused = [
    {
      path: ["people", "first", "retirementYear"],
      message: "From 2027 to 2055",
    },
  ];
  expect(retiringIn(2026)).toEqual(refused);
  expect(retiringIn(2056)).toEqual(refused);
  expect(retiringIn(null)).toEqual(refused);
});

test("someone already retired has no retirement year", () => {
  const profile = profileWith({ first: { retired: true } });
  const retiredWith = (retirementYear: number | null) =>
    refusedFields(profile, scenarioWith({ first: { retirementYear } }));
  expect(retiredWith(null)).toEqual([]);
  expect(retiredWith(2030)).toEqual(["people.first.retirementYear"]);
});

test("a death age is from the age reached in the balance date's year to 120", () => {
  const profile = profileWith({
    balanceDate,
    first: { born: { year: 1985, month: 3 } },
  });
  const dyingAt = (age: number) =>
    refusedFields(profile, scenarioWith({ deathAges: { first: age } }));
  // Reaches 41 in 2026.
  expect(dyingAt(41)).toEqual([]);
  expect(dyingAt(40)).toEqual(["assumptions.deathAges.first"]);
  expect(dyingAt(120)).toEqual([]);
  expect(dyingAt(121)).toEqual(["assumptions.deathAges.first"]);
});

test("an equity payout is a shareholder's, from the first period's year to the year of their death", () => {
  const profile = profileWith({
    balanceDate,
    first: {
      born: { year: 1985, month: 3 },
      employerShares: { purchaseYear: 2023 },
    },
    second: { employerShares: null },
  });
  const payout = (holder: Partner, year: number) =>
    refusedFields(
      profile,
      scenarioWith({
        deathAges: { first: 95 },
        equityPayout: { holder, year, amount: 200_000 },
      }),
    );
  expect(payout("first", 2026)).toEqual([]);
  expect(payout("first", 2025)).toEqual(["equityPayout.year"]);
  // Dies at 95: born 1985.
  expect(payout("first", 2080)).toEqual([]);
  expect(payout("first", 2081)).toEqual(["equityPayout.year"]);
  expect(payout("second", 2030)).toEqual(["equityPayout.holder"]);
});

test("with a December balance date, one-time items start the next year", () => {
  const profile = profileWith({
    balanceDate: { year: 2026, month: 12 },
    first: { employerShares: { purchaseYear: 2023 } },
  });
  const inYear = (year: number) =>
    refusedFields(
      profile,
      scenarioWith({
        equityPayout: { holder: "first", year, amount: 200_000 },
        oneTimeCosts: [{ year, label: "Car", amount: 30_000 }],
      }),
    );
  expect(inYear(2027)).toEqual([]);
  expect(inYear(2026)).toEqual(["equityPayout.year", "oneTimeCosts.0.year"]);
});

test("prepayments need a mortgage, start the year after the balance date's, and come one a year", () => {
  const prepaying = (years: number[], mortgage = fcacMortgage) =>
    refusedFields(
      profileWith({ balanceDate, mortgage }),
      scenarioWith({
        mortgagePrepayments: years.map((year) => ({ year, amount: 10_000 })),
      }),
    );
  expect(prepaying([2027, 2028])).toEqual([]);
  expect(prepaying([2026])).toEqual(["mortgagePrepayments.0.year"]);
  expect(prepaying([2028, 2028])).toEqual(["mortgagePrepayments.1.year"]);
  expect(
    refusedFields(
      profileWith({ mortgage: null }),
      scenarioWith({ mortgagePrepayments: [{ year: 2027, amount: 10_000 }] }),
    ),
  ).toEqual(["mortgagePrepayments.0"]);
});

test("prepayments end in the year the mortgage is paid off at its current payment", () => {
  const prepayingIn = (year: number) =>
    refusedFields(
      profileWith({ balanceDate, mortgage: fcacMortgage }),
      scenarioWith({ mortgagePrepayments: [{ year, amount: 10_000 }] }),
    );
  // Its 300th monthly payment, counting from September 2026, falls in September 2051.
  expect(prepayingIn(2051)).toEqual([]);
  expect(prepayingIn(2052)).toEqual(["mortgagePrepayments.0.year"]);
});

test("a one-time cost falls from the first period's year to the year of the last death", () => {
  const profile = profileWith({
    balanceDate,
    first: { born: { year: 1985, month: 3 } },
    second: { born: { year: 1987, month: 8 } },
  });
  const costIn = (year: number) =>
    refusedFields(
      profile,
      scenarioWith({
        deathAges: { first: 95, second: 97 },
        oneTimeCosts: [{ year, label: "Roof", amount: 25_000 }],
      }),
    );
  expect(costIn(2026)).toEqual([]);
  expect(costIn(2025)).toEqual(["oneTimeCosts.0.year"]);
  // The second dies last, at 97: born 1987.
  expect(costIn(2084)).toEqual([]);
  expect(costIn(2085)).toEqual(["oneTimeCosts.0.year"]);
});
