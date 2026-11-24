import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  exampleScenarioWith,
  fcacExampleMortgage,
} from "@/engine/exampleHousehold.helpers.test";
import type { Partner } from "@/engine/schema/partners";
import type { Headline } from "@/engine/schema/scenario";
import { scenarioRefusals } from "@/engine/schema/scenarioRefusals";

const balanceDate = { year: 2026, month: 9 };
const decemberBalanceDate = { year: 2026, month: 12 };

describe("retirement spending", () => {
  test("is from $30,000 to $150,000", () => {
    const refusalsSpending = (retirementSpending: number) =>
      scenarioRefusals(
        exampleProfileWith({}),
        exampleScenarioWith({ retirementSpending }),
      );
    const outside = [
      { path: ["retirementSpending"], message: "From 30000 to 150000" },
    ];
    expect(refusalsSpending(30_000)).toEqual([]);
    expect(refusalsSpending(150_000)).toEqual([]);
    expect(refusalsSpending(29_999)).toEqual(outside);
    expect(refusalsSpending(150_001)).toEqual(outside);
  });
});

describe("a lever's fixed range", () => {
  // Each slider's range.
  test.each([
    ["partTimeYears", 0, 10],
    ["cppStartAge", 60, 70],
    ["oasStartAge", 65, 70],
  ] as const)("holds %s from %d to %d", (lever, min, max) => {
    const refusalsHolding = (value: number) =>
      scenarioRefusals(
        exampleProfileWith({}),
        exampleScenarioWith({ people: { first: { [lever]: value } } }),
      );
    const outside = [
      {
        path: ["people", "first", lever],
        message: `From ${String(min)} to ${String(max)}`,
      },
    ];
    expect(refusalsHolding(min)).toEqual([]);
    expect(refusalsHolding(max)).toEqual([]);
    expect(refusalsHolding(min - 0.001)).toEqual(outside);
    expect(refusalsHolding(max + 0.001)).toEqual(outside);
  });
});

describe("an assumption's fixed range", () => {
  // Each slider's range. The renewal rate and prepayment privilege have one with a mortgage.
  test.each([
    ["investmentReturn", 0.01, 0.15],
    ["inflation", 0, 0.06],
    ["wageGrowth", 0, 0.06],
    ["survivorSpending", 0.5, 1],
    ["nonRegisteredInterestShare", 0, 1],
    ["mortgageRenewalRate", 0.01, 0.1],
    ["mortgagePrepaymentPrivilege", 0, 0.25],
  ] as const)("holds %s from %d to %d", (assumption, min, max) => {
    const refusalsHolding = (value: number) =>
      scenarioRefusals(
        exampleProfileWith({ mortgage: fcacExampleMortgage }),
        exampleScenarioWith({ assumptions: { [assumption]: value } }),
      );
    const outside = [
      {
        path: ["assumptions", assumption],
        message: `From ${String(min)} to ${String(max)}`,
      },
    ];
    expect(refusalsHolding(min)).toEqual([]);
    expect(refusalsHolding(max)).toEqual([]);
    expect(refusalsHolding(min - 0.001)).toEqual(outside);
    expect(refusalsHolding(max + 0.001)).toEqual(outside);
  });
});

describe("part-time pay", () => {
  test("is from $0 to the person's career pay", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: false, pay: 72_500 } },
    });
    const refusalsPayingPartTime = (partTimePay: number) =>
      scenarioRefusals(
        profile,
        exampleScenarioWith({ people: { first: { partTimePay } } }),
      );
    expect(refusalsPayingPartTime(0)).toEqual([]);
    expect(refusalsPayingPartTime(72_500)).toEqual([]);
    expect(refusalsPayingPartTime(72_501)).toEqual([
      { path: ["people", "first", "partTimePay"], message: "From 0 to 72500" },
    ]);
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
    expect(scenarioRefusals(profile, scenario)).toEqual([]);
  });
});

describe("the renewal rate and prepayment privilege", () => {
  test("have no range without a mortgage", () => {
    const outsideTheirRanges = exampleScenarioWith({
      assumptions: { mortgageRenewalRate: 0.5, mortgagePrepaymentPrivilege: 1 },
    });
    expect(
      scenarioRefusals(
        exampleProfileWith({ mortgage: null }),
        outsideTheirRanges,
      ),
    ).toEqual([]);
    expect(
      scenarioRefusals(
        exampleProfileWith({ mortgage: fcacExampleMortgage }),
        outsideTheirRanges,
      ),
    ).toEqual([
      {
        path: ["assumptions", "mortgageRenewalRate"],
        message: "From 0.01 to 0.1",
      },
      {
        path: ["assumptions", "mortgagePrepaymentPrivilege"],
        message: "From 0 to 0.25",
      },
    ]);
  });
});

describe("the headline", () => {
  test("isn't the earliest retirement date when both are retired", () => {
    const bothRetired = exampleProfileWith({
      people: { first: { retired: true }, second: { retired: true } },
    });
    const refusalsSolvingFor = (headline: Headline | null) =>
      scenarioRefusals(
        bothRetired,
        exampleScenarioWith({
          headline,
          people: {
            first: { plannedRetirementYear: null },
            second: { plannedRetirementYear: null },
          },
        }),
      );
    expect(refusalsSolvingFor("sustainableSpending")).toEqual([]);
    expect(refusalsSolvingFor(null)).toEqual([]);
    expect(refusalsSolvingFor("earliestRetirementDate")).toEqual([
      { path: ["headline"], message: "No retirement date to solve for" },
    ]);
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
    expect(scenarioRefusals(secondWorking, datingSecond)).toEqual([]);
  });
});

describe("a planned retirement year", () => {
  test("for someone working, is from the year after the balance date to the year they turn 70", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { retired: false, born: { year: 1985, month: 3 } } },
    });
    const refusalsRetiringIn = (plannedRetirementYear: number | null) =>
      scenarioRefusals(
        profile,
        exampleScenarioWith({ people: { first: { plannedRetirementYear } } }),
      );
    expect(refusalsRetiringIn(2027)).toEqual([]);
    // Turns 70: born 1985.
    expect(refusalsRetiringIn(2055)).toEqual([]);
    const outside = [
      {
        path: ["people", "first", "plannedRetirementYear"],
        message: "From 2027 to 2055",
      },
    ];
    expect(refusalsRetiringIn(2026)).toEqual(outside);
    expect(refusalsRetiringIn(2056)).toEqual(outside);
    expect(refusalsRetiringIn(null)).toEqual(outside);
  });

  test("for someone already retired, is none", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: true } },
    });
    const refusalsRetiredWith = (plannedRetirementYear: number | null) =>
      scenarioRefusals(
        profile,
        exampleScenarioWith({ people: { first: { plannedRetirementYear } } }),
      );
    expect(refusalsRetiredWith(null)).toEqual([]);
    expect(refusalsRetiredWith(2030)).toEqual([
      {
        path: ["people", "first", "plannedRetirementYear"],
        message: "None for someone already retired",
      },
    ]);
  });
});

describe("a death age", () => {
  test("is from the age reached in the balance date's year to 120", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { born: { year: 1985, month: 3 } } },
    });
    const refusalsDyingAt = (age: number) =>
      scenarioRefusals(
        profile,
        exampleScenarioWith({
          assumptions: { deathAges: { first: age } },
          equityPayout: null,
          oneTimeCosts: [],
        }),
      );
    // Reaches 41 in 2026.
    const outside = [
      {
        path: ["assumptions", "deathAges", "first"],
        message: "From 41 to 120",
      },
    ];
    expect(refusalsDyingAt(41)).toEqual([]);
    expect(refusalsDyingAt(40)).toEqual(outside);
    expect(refusalsDyingAt(120)).toEqual([]);
    expect(refusalsDyingAt(121)).toEqual(outside);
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
    const refusalsDyingAt = (first: number, second: number) =>
      scenarioRefusals(
        profile,
        exampleScenarioWith({
          assumptions: { deathAges: { first, second } },
          equityPayout: { holder: "first", year: 2080, amount: 200_000 },
          oneTimeCosts: [],
        }),
      );
    // The first, born 1985, is 95 in 2080. The second, born 1987, reaches 39 in 2026.
    expect(refusalsDyingAt(95, 39)).toEqual([]);
    // Lowering it past the payout is refused, and the payout stays where it is.
    expect(refusalsDyingAt(94, 39)).toEqual([
      {
        path: ["assumptions", "deathAges", "first"],
        message: "From 95 to 120",
      },
      { path: ["equityPayout", "year"], message: "From 2026 to 2079" },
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
    const refusalsDyingAt = (first: number, second: number) =>
      scenarioRefusals(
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
    expect(refusalsDyingAt(95, 96)).toEqual([]);
    // Now both die before the last cost. Raising the first to 98, or the second to 96, would fix that.
    expect(refusalsDyingAt(95, 95)).toEqual([
      {
        path: ["assumptions", "deathAges", "first"],
        message: "From 98 to 120",
      },
      {
        path: ["assumptions", "deathAges", "second"],
        message: "From 96 to 120",
      },
      { path: ["oneTimeCosts", 0, "year"], message: "From 2026 to 2082" },
    ]);
    // The second outlives the last cost, so the first's lowest stays 41, the age reached in 2026.
    expect(refusalsDyingAt(41, 97)).toEqual([]);
  });
});

describe("an equity payout", () => {
  const scenarioPayingOut = (holder: Partner, year: number) =>
    exampleScenarioWith({
      assumptions: { deathAges: { first: 95, second: 97 } },
      equityPayout: { holder, year, amount: 200_000 },
      oneTimeCosts: [],
    });

  test("is a shareholder's, from the balance date's year to the year of their death", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: {
          born: { year: 1985, month: 3 },
          employerShares: { purchaseYear: 2023 },
        },
        second: { born: { year: 1987, month: 8 }, employerShares: null },
      },
    });
    const refusalsPayingOut = (holder: Partner, year: number) =>
      scenarioRefusals(profile, scenarioPayingOut(holder, year));
    expect(refusalsPayingOut("first", 2026)).toEqual([]);
    expect(refusalsPayingOut("first", 2025)).toEqual([
      { path: ["equityPayout", "year"], message: "From 2026 to 2080" },
    ]);
    // Dies at 95: born 1985.
    expect(refusalsPayingOut("first", 2080)).toEqual([]);
    expect(refusalsPayingOut("first", 2081)).toEqual([
      {
        path: ["assumptions", "deathAges", "first"],
        message: "From 96 to 120",
      },
      { path: ["equityPayout", "year"], message: "From 2026 to 2080" },
    ]);
    expect(refusalsPayingOut("second", 2030)).toEqual([
      { path: ["equityPayout", "holder"], message: "Holds no employer shares" },
    ]);
  });

  test("starts the next year when the balance date is in December, whose period is empty", () => {
    const profile = exampleProfileWith({
      balanceDate: decemberBalanceDate,
      people: {
        first: {
          born: { year: 1985, month: 3 },
          employerShares: { purchaseYear: 2023 },
        },
      },
    });
    const refusalsPayingOutIn = (year: number) =>
      scenarioRefusals(profile, scenarioPayingOut("first", year));
    expect(refusalsPayingOutIn(2027)).toEqual([]);
    // Dies at 95: born 1985.
    expect(refusalsPayingOutIn(2026)).toEqual([
      { path: ["equityPayout", "year"], message: "From 2027 to 2080" },
    ]);
  });
});

describe("mortgage prepayments", () => {
  const scenarioPrepayingIn = (...years: number[]) =>
    exampleScenarioWith({
      mortgagePrepayments: years.map((year) => ({ year, amount: 10_000 })),
    });
  const profile = exampleProfileWith({
    balanceDate,
    mortgage: fcacExampleMortgage,
  });
  const refusalsPrepayingIn = (...years: number[]) =>
    scenarioRefusals(profile, scenarioPrepayingIn(...years));

  test("need a mortgage", () => {
    expect(
      scenarioRefusals(
        exampleProfileWith({ mortgage: null }),
        scenarioPrepayingIn(2027),
      ),
    ).toEqual([{ path: ["mortgagePrepayments"], message: "Needs a mortgage" }]);
  });

  test("start the year after the balance date's", () => {
    expect(refusalsPrepayingIn(2027)).toEqual([]);
    expect(refusalsPrepayingIn(2026)).toEqual([
      {
        path: ["mortgagePrepayments", 0, "year"],
        message: "From 2027 to 2051",
      },
    ]);
  });

  test("come one a year", () => {
    expect(refusalsPrepayingIn(2027, 2028)).toEqual([]);
    expect(refusalsPrepayingIn(2028, 2028)).toEqual([
      { path: ["mortgagePrepayments", 1, "year"], message: "One a year" },
    ]);
  });

  test("are at least $100 each", () => {
    // The smallest prepayment the planner offers.
    const refusalsPrepaying = (amount: number) =>
      scenarioRefusals(
        profile,
        exampleScenarioWith({ mortgagePrepayments: [{ year: 2027, amount }] }),
      );
    expect(refusalsPrepaying(100)).toEqual([]);
    expect(refusalsPrepaying(99.99)).toEqual([
      { path: ["mortgagePrepayments", 0, "amount"], message: "At least 100" },
    ]);
  });

  test("end in the year the mortgage is paid off at its current payment", () => {
    // FCAC's example's 300th monthly payment, counting from September 2026, falls in September 2051.
    expect(refusalsPrepayingIn(2051)).toEqual([]);
    expect(refusalsPrepayingIn(2052)).toEqual([
      {
        path: ["mortgagePrepayments", 0, "year"],
        message: "From 2027 to 2051",
      },
    ]);
  });
});

describe("a one-time cost", () => {
  const scenarioWithCostIn = (year: number) =>
    exampleScenarioWith({
      assumptions: { deathAges: { first: 95, second: 97 } },
      equityPayout: null,
      oneTimeCosts: [{ year, label: "Roof", amount: 25_000 }],
    });
  const people = {
    first: { born: { year: 1985, month: 3 } },
    second: { born: { year: 1987, month: 8 } },
  };

  test("falls from the balance date's year to the year of the last death", () => {
    const profile = exampleProfileWith({ balanceDate, people });
    expect(scenarioRefusals(profile, scenarioWithCostIn(2026))).toEqual([]);
    expect(scenarioRefusals(profile, scenarioWithCostIn(2025))).toEqual([
      { path: ["oneTimeCosts", 0, "year"], message: "From 2026 to 2084" },
    ]);
    // The second dies last, at 97: born 1987.
    expect(scenarioRefusals(profile, scenarioWithCostIn(2084))).toEqual([]);
    // Both die before the cost, so both death ages are refused, and so is the cost's year.
    expect(scenarioRefusals(profile, scenarioWithCostIn(2085))).toEqual([
      {
        path: ["assumptions", "deathAges", "first"],
        message: "From 100 to 120",
      },
      {
        path: ["assumptions", "deathAges", "second"],
        message: "From 98 to 120",
      },
      { path: ["oneTimeCosts", 0, "year"], message: "From 2026 to 2084" },
    ]);
  });

  test("starts the next year when the balance date is in December, whose period is empty", () => {
    const profile = exampleProfileWith({
      balanceDate: decemberBalanceDate,
      people,
    });
    expect(scenarioRefusals(profile, scenarioWithCostIn(2027))).toEqual([]);
    expect(scenarioRefusals(profile, scenarioWithCostIn(2026))).toEqual([
      { path: ["oneTimeCosts", 0, "year"], message: "From 2027 to 2084" },
    ]);
  });
});
