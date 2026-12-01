import { describe, expect, test } from "vitest";
import {
  exampleProfileWith,
  fcacExampleMortgage,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/scenario/newScenario";
import {
  scenarioLimits,
  type Limits,
  type ScenarioLimits,
} from "@/engine/scenario/scenarioCheck";

const balanceDate = { year: 2026, month: 9 };
const decemberBalanceDate = { year: 2026, month: 12 };

describe("a fixed limit", () => {
  // Each of these limits is the same for every household. The renewal rate's and prepayment privilege's need a mortgage.
  test.each<{
    name: string;
    limitsOf: (limits: ScenarioLimits) => Limits | null;
    limits: Limits;
  }>([
    {
      name: "retirement spending",
      limitsOf: ({ levers }) => levers.retirementSpending,
      limits: { min: 30_000, max: 150_000 },
    },
    {
      name: "part-time years",
      limitsOf: ({ levers }) => levers.people.first.partTimeYears,
      limits: { min: 0, max: 10 },
    },
    {
      name: "the CPP start age",
      limitsOf: ({ levers }) => levers.people.first.cppStartAge,
      limits: { min: 60, max: 70 },
    },
    {
      name: "the OAS start age",
      limitsOf: ({ levers }) => levers.people.first.oasStartAge,
      limits: { min: 65, max: 70 },
    },
    {
      name: "the investment return",
      limitsOf: ({ assumptions }) => assumptions.investmentReturn,
      limits: { min: 0, max: 0.15 },
    },
    {
      name: "inflation",
      limitsOf: ({ assumptions }) => assumptions.inflation,
      limits: { min: 0, max: 0.06 },
    },
    {
      name: "wage growth",
      limitsOf: ({ assumptions }) => assumptions.wageGrowth,
      limits: { min: 0, max: 0.06 },
    },
    {
      name: "survivor spending",
      limitsOf: ({ assumptions }) => assumptions.survivorSpending,
      limits: { min: 0.5, max: 1 },
    },
    {
      name: "the non-registered interest share",
      limitsOf: ({ assumptions }) => assumptions.nonRegisteredInterestShare,
      limits: { min: 0, max: 1 },
    },
    {
      name: "the renewal rate",
      limitsOf: ({ assumptions }) => assumptions.mortgageRenewalRate,
      limits: { min: 0.01, max: 0.1 },
    },
    {
      name: "the prepayment privilege",
      limitsOf: ({ assumptions }) => assumptions.mortgagePrepaymentPrivilege,
      limits: { min: 0, max: 0.25 },
    },
  ])("for $name is from $limits.min to $limits.max", ({ limitsOf, limits }) => {
    const profile = exampleProfileWith({ mortgage: fcacExampleMortgage });
    expect(limitsOf(scenarioLimits(profile, newScenario(profile)))).toEqual(
      limits,
    );
  });
});

describe("a planned retirement year", () => {
  test("for someone working, is from the year after the balance date's to the year they turn 70", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { retired: false, born: { year: 1985, month: 3 } } },
    });
    // The balance date is in 2026. Born 1985, they turn 70 in 2055.
    expect(
      scenarioLimits(profile, newScenario(profile)).levers.people.first
        .plannedRetirementYear,
    ).toEqual({ min: 2027, max: 2055 });
  });

  test("for someone already retired, is none", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: true } },
    });
    expect(
      scenarioLimits(profile, newScenario(profile)).levers.people.first
        .plannedRetirementYear,
    ).toBeNull();
  });
});

describe("part-time pay", () => {
  test("is from $0 to the person's career pay", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: false, pay: 72_500 } },
    });
    expect(
      scenarioLimits(profile, newScenario(profile)).levers.people.first
        .partTimePay,
    ).toEqual({ min: 0, max: 72_500 });
  });

  test("is none for someone already retired, who is paid their household profile's part-time pay", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: true } },
    });
    expect(
      scenarioLimits(profile, newScenario(profile)).levers.people.first
        .partTimePay,
    ).toBeNull();
  });
});

describe("the renewal rate and prepayment privilege", () => {
  test("are none without a mortgage", () => {
    const profile = exampleProfileWith({ mortgage: null });
    const { assumptions } = scenarioLimits(profile, newScenario(profile));
    expect(assumptions.mortgageRenewalRate).toBeNull();
    expect(assumptions.mortgagePrepaymentPrivilege).toBeNull();
  });
});

describe("a death age", () => {
  test("is from the age reached in the balance date's year to 120", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { born: { year: 1985, month: 3 } } },
    });
    const scenario = newScenarioWith(profile, {
      oneTimeEvents: { equityPayout: null, oneTimeCosts: [] },
    });
    // Born 1985, they reach 41 in 2026. 120 is the oldest death age the planner offers.
    expect(
      scenarioLimits(profile, scenario).assumptions.deathAges.first,
    ).toEqual({ min: 41, max: 120 });
  });
});

describe("a death age's lowest value", () => {
  const profile = exampleProfileWith({
    balanceDate,
    people: {
      first: { born: { year: 1985, month: 3 } },
      second: { born: { year: 1987, month: 8 } },
    },
  });
  const scenarioWithSecondDyingAt = (second: number) =>
    newScenarioWith(profile, {
      assumptions: { deathAges: { second } },
      oneTimeEvents: {
        equityPayout: null,
        oneTimeCosts: [
          { id: "a", year: 2083, label: "Roof", amount: 25_000 },
          { id: "b", year: 2070, label: "Car", amount: 30_000 },
        ],
      },
    });

  test("rises to the age reached in the year of the holder's own payout", () => {
    const scenario = newScenarioWith(profile, {
      oneTimeEvents: {
        equityPayout: { holder: "first", year: 2080, amount: 200_000 },
        oneTimeCosts: [],
      },
    });
    // Born 1985, they're 95 in the payout's year, 2080.
    expect(
      scenarioLimits(profile, scenario).assumptions.deathAges.first,
    ).toEqual({ min: 95, max: 120 });
  });

  test("rises to the age reached in the last one-time cost's year when the other partner dies before it", () => {
    // The second, born 1987, dies at 95 in 2082, before the last cost, in 2083. The first, born 1985, is 98 then.
    expect(
      scenarioLimits(profile, scenarioWithSecondDyingAt(95)).assumptions
        .deathAges.first,
    ).toEqual({ min: 98, max: 120 });
  });

  test("stays at the age reached in the balance date's year when the other partner outlives the last one-time cost", () => {
    // The second, born 1987, dies at 97 in 2084, after the last cost. The first, born 1985, reaches 41 in 2026.
    expect(
      scenarioLimits(profile, scenarioWithSecondDyingAt(97)).assumptions
        .deathAges.first,
    ).toEqual({ min: 41, max: 120 });
  });
});

describe("an equity payout's year", () => {
  const people = {
    first: {
      born: { year: 1985, month: 3 },
      employerShares: { purchaseYear: 2023 },
    },
  };
  test("is from the opening year to the year of the holder's death", () => {
    const profile = exampleProfileWith({ balanceDate, people });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 95 } },
    });
    // A September 2026 balance date's opening year is 2026. Born 1985, they die at 95 in 2080.
    expect(
      scenarioLimits(profile, scenario).oneTimeEvents.equityPayoutYear.first,
    ).toEqual({
      min: 2026,
      max: 2080,
    });
  });

  test("starts in the opening year, which is the next year when the balance date is in December", () => {
    const profile = exampleProfileWith({
      balanceDate: decemberBalanceDate,
      people,
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 95 } },
    });
    // A December 2026 balance date's opening year is 2027. Born 1985, they die at 95 in 2080.
    expect(
      scenarioLimits(profile, scenario).oneTimeEvents.equityPayoutYear.first,
    ).toEqual({
      min: 2027,
      max: 2080,
    });
  });

  test("is none for someone with no employer shares", () => {
    const profile = exampleProfileWith({
      people: { second: { employerShares: null } },
    });
    expect(
      scenarioLimits(profile, newScenario(profile)).oneTimeEvents
        .equityPayoutYear.second,
    ).toBeNull();
  });
});

describe("a prepayment's year", () => {
  test("is none without a mortgage", () => {
    const profile = exampleProfileWith({ mortgage: null });
    expect(
      scenarioLimits(profile, newScenario(profile)).oneTimeEvents
        .mortgagePrepaymentYear,
    ).toBeNull();
  });

  test("is from the year after the balance date's to the year the mortgage is paid off at its current payment", () => {
    const profile = exampleProfileWith({
      balanceDate,
      mortgage: fcacExampleMortgage,
    });
    // The balance date is in 2026. FCAC's example's 300th monthly payment, counting from September 2026, falls in
    // September 2051.
    expect(
      scenarioLimits(profile, newScenario(profile)).oneTimeEvents
        .mortgagePrepaymentYear,
    ).toEqual({ min: 2027, max: 2051 });
  });
});

describe("a one-time cost's year", () => {
  const people = {
    first: { born: { year: 1985, month: 3 } },
    second: { born: { year: 1987, month: 8 } },
  };
  test("is from the opening year to the year of the last death", () => {
    const profile = exampleProfileWith({ balanceDate, people });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 95, second: 97 } },
    });
    // A September 2026 balance date's opening year is 2026. The second, born 1987, dies last, at 97 in 2084.
    expect(
      scenarioLimits(profile, scenario).oneTimeEvents.oneTimeCostYear,
    ).toEqual({
      min: 2026,
      max: 2084,
    });
  });

  test("starts in the opening year, which is the next year when the balance date is in December", () => {
    const profile = exampleProfileWith({
      balanceDate: decemberBalanceDate,
      people,
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { deathAges: { first: 95, second: 97 } },
    });
    // A December 2026 balance date's opening year is 2027. The second, born 1987, dies last, at 97 in 2084.
    expect(
      scenarioLimits(profile, scenario).oneTimeEvents.oneTimeCostYear,
    ).toEqual({
      min: 2027,
      max: 2084,
    });
  });
});
