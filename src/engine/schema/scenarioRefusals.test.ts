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

// Each refusal as "dotted path: message".
const refusals = (profile: HouseholdProfile, scenario: Scenario) =>
  scenarioRefusals(profile, scenario).map(
    ({ path, message }) => `${path.join(".")}: ${message}`,
  );

type FixedRange = [
  field: string,
  min: number,
  max: number,
  holding: (value: number) => Scenario,
];

const balanceDate = { year: 2026, month: 9 };
const decemberBalanceDate = { year: 2026, month: 12 };

describe("a fixed range", () => {
  // Each slider's range, and the scenario holding a value there.
  const fixedRanges: FixedRange[] = [
    [
      "retirementSpending",
      30_000,
      150_000,
      (retirementSpending) => exampleScenarioWith({ retirementSpending }),
    ],
    [
      "people.first.partTimeYears",
      0,
      10,
      (partTimeYears) =>
        exampleScenarioWith({ people: { first: { partTimeYears } } }),
    ],
    [
      "people.second.cppStartAge",
      60,
      70,
      (cppStartAge) =>
        exampleScenarioWith({ people: { second: { cppStartAge } } }),
    ],
    [
      "people.first.oasStartAge",
      65,
      70,
      (oasStartAge) =>
        exampleScenarioWith({ people: { first: { oasStartAge } } }),
    ],
    ...(
      [
        ["investmentReturn", 0.01, 0.15],
        ["inflation", 0, 0.06],
        ["wageGrowth", 0, 0.06],
        ["survivorSpending", 0.5, 1],
        ["nonRegisteredInterestShare", 0, 1],
        ["mortgageRenewalRate", 0.01, 0.1],
        ["mortgagePrepaymentPrivilege", 0, 0.25],
      ] as const
    ).map(([assumption, min, max]): FixedRange => [
      `assumptions.${assumption}`,
      min,
      max,
      (value) => exampleScenarioWith({ assumptions: { [assumption]: value } }),
    ]),
  ];

  test.each(fixedRanges)(
    "holds %s from %d to %d",
    (field, min, max, holding) => {
      const refused = (value: number) =>
        refusals(exampleProfileWith({}), holding(value));
      expect(refused(min)).toEqual([]);
      expect(refused(max)).toEqual([]);
      const range = [`${field}: From ${String(min)} to ${String(max)}`];
      expect(refused(min - 0.001)).toEqual(range);
      expect(refused(max + 0.001)).toEqual(range);
    },
  );
});

describe("part-time pay", () => {
  test("is from $0 to the person's career pay, rounded down to the nearest $1,000", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: false, pay: 72_500 } },
    });
    const paid = (partTimePay: number) =>
      refusals(
        profile,
        exampleScenarioWith({ people: { first: { partTimePay } } }),
      );
    expect(paid(0)).toEqual([]);
    expect(paid(72_000)).toEqual([]);
    expect(paid(72_001)).toEqual(["people.first.partTimePay: From 0 to 72000"]);
  });

  test("has no range for someone already retired, who is paid their household profile's part-time pay", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: true, pay: 20_000 } },
    });
    const scenario = exampleScenarioWith({
      people: {
        first: { plannedRetirementYear: null, partTimePay: 50_000 },
      },
    });
    expect(refusals(profile, scenario)).toEqual([]);
  });
});

describe("the renewal rate and prepayment privilege", () => {
  test("have no range without a mortgage", () => {
    const outsideTheirRanges = exampleScenarioWith({
      assumptions: { mortgageRenewalRate: 0.5, mortgagePrepaymentPrivilege: 1 },
    });
    expect(
      refusedFields(exampleProfileWith({ mortgage: null }), outsideTheirRanges),
    ).toEqual([]);
    expect(
      refusedFields(
        exampleProfileWith({ mortgage: fcacExampleMortgage }),
        outsideTheirRanges,
      ),
    ).toEqual([
      "assumptions.mortgageRenewalRate",
      "assumptions.mortgagePrepaymentPrivilege",
    ]);
  });
});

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

describe("a death age's lowest value", () => {
  test("rises so the person lives to the year of their own payout", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: {
          born: { year: 1985, month: 3 },
          employerShares: { purchaseYear: 2023 },
        },
        second: { born: { year: 1987, month: 8 } },
      },
    });
    const dyingAt = (first: number, second: number) =>
      refusals(
        profile,
        exampleScenarioWith({
          assumptions: { deathAges: { first, second } },
          equityPayout: { holder: "first", year: 2080, amount: 200_000 },
          oneTimeCosts: [],
        }),
      );
    // The first, born 1985, is 95 in 2080. The second, born 1987, reaches 39 in 2026.
    expect(dyingAt(95, 39)).toEqual([]);
    // Lowering it past the payout is refused, and the payout stays where it is.
    expect(dyingAt(94, 39)).toEqual([
      "assumptions.deathAges.first: From 95 to 120",
      "equityPayout.year: From 2026 to 2079",
    ]);
  });

  test("rises to the last one-time cost's year when the other partner dies before it", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: { born: { year: 1985, month: 3 } },
        second: { born: { year: 1987, month: 8 } },
      },
    });
    const dyingAt = (first: number, second: number) =>
      refusals(
        profile,
        exampleScenarioWith({
          assumptions: { deathAges: { first, second } },
          equityPayout: null,
          oneTimeCosts: [
            { year: 2083, label: "Roof", amount: 25_000 },
            { year: 2070, label: "Car", amount: 30_000 },
          ],
        }),
      );
    // The first, born 1985, dies in 2080 at 95, before the last cost, in 2083. The second, born 1987, is 96 then.
    expect(dyingAt(95, 96)).toEqual([]);
    // Now both die before it, so either could live to it: the first, at 98.
    expect(dyingAt(95, 95)).toEqual([
      "assumptions.deathAges.first: From 98 to 120",
      "assumptions.deathAges.second: From 96 to 120",
      "oneTimeCosts.0.year: From 2026 to 2082",
    ]);
    // The second outlives the last cost, so the first's stays the age reached in 2026.
    expect(dyingAt(41, 97)).toEqual([]);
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
    expect(payout("first", 2081)).toEqual([
      "assumptions.deathAges.first",
      "equityPayout.year",
    ]);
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

  test("are at least $100 each", () => {
    // The smallest prepayment the planner offers.
    const paying = (amount: number) =>
      refusals(
        profile,
        exampleScenarioWith({ mortgagePrepayments: [{ year: 2027, amount }] }),
      );
    expect(paying(100)).toEqual([]);
    expect(paying(99.99)).toEqual([
      "mortgagePrepayments.0.amount: At least 100",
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
      "assumptions.deathAges.first",
      "assumptions.deathAges.second",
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
