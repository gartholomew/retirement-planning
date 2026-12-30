import { describe, expect, test } from "vitest";
import {
  exampleHouseholdProfileWith,
  fcacExampleMortgage,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/scenario/newScenario";
import { scenarioLimits } from "@/engine/scenario/scenarioCheck";

// Only the scenario module can import `scenarioLimits`, so these tests move to the functions the screens use.
// TODO(https://github.com/gartholomew/retirement-planning/issues/80): shortcut: tests the limits on a prepayment's year through `scenarioLimits`; test them through the function its screen uses, and any lever or assumption limits still tested here through `scenarioField`.
// TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: tests the limits on an equity payout's year through `scenarioLimits`; test them through the function its screen uses, and any lever or assumption limits still tested here through `scenarioField`.
// TODO(https://github.com/gartholomew/retirement-planning/issues/83): shortcut: tests the limits on a one-time cost's year through `scenarioLimits`; test them through the function its screen uses, and any lever or assumption limits still tested here through `scenarioField`.

const balanceDate = { year: 2026, month: 9 };
const decemberBalanceDate = { year: 2026, month: 12 };

describe("a planned retirement year", () => {
  test("for someone working, is from the year after the balance date's to the year they turn 70", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people: {
        partnerA: { isRetired: false, born: { year: 1985, month: 3 } },
      },
    });
    // The balance date is in 2026. Born 1985, they turn 70 in 2055.
    expect(
      scenarioLimits(householdProfile, newScenario(householdProfile)).levers
        .people.partnerA.plannedRetirementYear,
    ).toEqual({ min: 2027, max: 2055 });
  });

  test("for someone already retired, is none", () => {
    const householdProfile = exampleHouseholdProfileWith({
      people: { partnerA: { isRetired: true } },
    });
    expect(
      scenarioLimits(householdProfile, newScenario(householdProfile)).levers
        .people.partnerA.plannedRetirementYear,
    ).toBeNull();
  });
});

describe("part-time pay", () => {
  test("is from $0 to the person's career pay", () => {
    const householdProfile = exampleHouseholdProfileWith({
      people: { partnerA: { isRetired: false, pay: 72_500 } },
    });
    expect(
      scenarioLimits(householdProfile, newScenario(householdProfile)).levers
        .people.partnerA.partTimePay,
    ).toEqual({ min: 0, max: 72_500 });
  });

  test("is none for someone already retired, who is paid their household profile's part-time pay", () => {
    const householdProfile = exampleHouseholdProfileWith({
      people: { partnerA: { isRetired: true } },
    });
    expect(
      scenarioLimits(householdProfile, newScenario(householdProfile)).levers
        .people.partnerA.partTimePay,
    ).toBeNull();
  });
});

describe("the renewal rate and prepayment privilege", () => {
  test("are none without a mortgage", () => {
    const householdProfile = exampleHouseholdProfileWith({ mortgage: null });
    const { assumptions } = scenarioLimits(
      householdProfile,
      newScenario(householdProfile),
    );
    expect(assumptions.mortgageRenewalRate).toBeNull();
    expect(assumptions.mortgagePrepaymentPrivilege).toBeNull();
  });

  test("are set with a mortgage", () => {
    const householdProfile = exampleHouseholdProfileWith({
      mortgage: fcacExampleMortgage,
    });
    const { assumptions } = scenarioLimits(
      householdProfile,
      newScenario(householdProfile),
    );
    expect(assumptions.mortgageRenewalRate).not.toBeNull();
    expect(assumptions.mortgagePrepaymentPrivilege).not.toBeNull();
  });
});

describe("a death age", () => {
  test("is from the age reached in the balance date's year to 120", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people: { partnerA: { born: { year: 1985, month: 3 } } },
    });
    const scenario = newScenarioWith(householdProfile, {
      oneTimeEvents: { equityPayout: null, oneTimeCosts: [] },
    });
    // Born 1985, they reach 41 in 2026. 120 is the oldest death age the planner offers.
    expect(
      scenarioLimits(householdProfile, scenario).assumptions.deathAges.partnerA,
    ).toEqual({ min: 41, max: 120 });
  });
});

describe("a death age's lowest value", () => {
  const householdProfile = exampleHouseholdProfileWith({
    balanceDate,
    people: {
      partnerA: { born: { year: 1985, month: 3 } },
      partnerB: { born: { year: 1987, month: 8 } },
    },
  });
  const scenarioWithPartnerBDyingAt = (deathAge: number) =>
    newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerB: deathAge } },
      oneTimeEvents: {
        equityPayout: null,
        oneTimeCosts: [
          { id: "a", year: 2083, label: "Roof", amount: 25_000 },
          { id: "b", year: 2070, label: "Car", amount: 30_000 },
        ],
      },
    });

  test("rises to the age reached in the year of the holder's own payout", () => {
    const scenario = newScenarioWith(householdProfile, {
      oneTimeEvents: {
        equityPayout: { holder: "partnerA", year: 2080, amount: 200_000 },
        oneTimeCosts: [],
      },
    });
    // Born 1985, they're 95 in the payout's year, 2080.
    expect(
      scenarioLimits(householdProfile, scenario).assumptions.deathAges.partnerA,
    ).toEqual({ min: 95, max: 120 });
  });

  test("rises to the age reached in the last one-time cost's year when the other partner dies before it", () => {
    // Partner B, born 1987, dies at 95 in 2082, before the last cost, in 2083. Partner A, born 1985, is 98 then.
    expect(
      scenarioLimits(householdProfile, scenarioWithPartnerBDyingAt(95))
        .assumptions.deathAges.partnerA,
    ).toEqual({ min: 98, max: 120 });
  });

  test("rises for partner B when partner A dies before the last one-time cost", () => {
    // Partner A, born 1985, dies at 95 in 2080, before the last cost, in 2083. Partner B, born 1987, is 96 then.
    expect(
      scenarioLimits(householdProfile, scenarioWithPartnerBDyingAt(97))
        .assumptions.deathAges.partnerB,
    ).toEqual({ min: 96, max: 120 });
  });

  test("stays at the age reached in the balance date's year when the other partner outlives the last one-time cost", () => {
    // Partner B, born 1987, dies at 97 in 2084, after the last cost. Partner A, born 1985, reaches 41 in 2026.
    expect(
      scenarioLimits(householdProfile, scenarioWithPartnerBDyingAt(97))
        .assumptions.deathAges.partnerA,
    ).toEqual({ min: 41, max: 120 });
  });
});

describe("an equity payout's year", () => {
  const people = {
    partnerA: {
      born: { year: 1985, month: 3 },
      employerShares: { purchaseYear: 2023 },
    },
  };
  test("is from the opening year to the year of the holder's death", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people,
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 95 } },
    });
    // A September 2026 balance date's opening year is 2026. Born 1985, they die at 95 in 2080.
    expect(
      scenarioLimits(householdProfile, scenario).oneTimeEvents.equityPayoutYear
        .partnerA,
    ).toEqual({
      min: 2026,
      max: 2080,
    });
  });

  test("starts in the opening year, which is the next year when the balance date is in December", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: decemberBalanceDate,
      people,
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 95 } },
    });
    // A December 2026 balance date's opening year is 2027. Born 1985, they die at 95 in 2080.
    expect(
      scenarioLimits(householdProfile, scenario).oneTimeEvents.equityPayoutYear
        .partnerA,
    ).toEqual({
      min: 2027,
      max: 2080,
    });
  });

  test("is none for someone with no employer shares", () => {
    const householdProfile = exampleHouseholdProfileWith({
      people: { partnerB: { employerShares: null } },
    });
    expect(
      scenarioLimits(householdProfile, newScenario(householdProfile))
        .oneTimeEvents.equityPayoutYear.partnerB,
    ).toBeNull();
  });
});

describe("a prepayment's year", () => {
  test("is none without a mortgage", () => {
    const householdProfile = exampleHouseholdProfileWith({ mortgage: null });
    expect(
      scenarioLimits(householdProfile, newScenario(householdProfile))
        .oneTimeEvents.mortgagePrepaymentYear,
    ).toBeNull();
  });

  test("is from the year after the balance date's to the year the mortgage is paid off at its current payment", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      mortgage: fcacExampleMortgage,
    });
    // The balance date is in 2026. FCAC's example's 300th monthly payment, counting from September 2026, falls in
    // September 2051.
    expect(
      scenarioLimits(householdProfile, newScenario(householdProfile))
        .oneTimeEvents.mortgagePrepaymentYear,
    ).toEqual({ min: 2027, max: 2051 });
  });
});

describe("a one-time cost's year", () => {
  const people = {
    partnerA: { born: { year: 1985, month: 3 } },
    partnerB: { born: { year: 1987, month: 8 } },
  };
  test("is from the opening year to the year of the last death", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate,
      people,
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 95, partnerB: 97 } },
    });
    // A September 2026 balance date's opening year is 2026. Partner B, born 1987, dies last, at 97 in 2084.
    expect(
      scenarioLimits(householdProfile, scenario).oneTimeEvents.oneTimeCostYear,
    ).toEqual({
      min: 2026,
      max: 2084,
    });
  });

  test("starts in the opening year, which is the next year when the balance date is in December", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: decemberBalanceDate,
      people,
    });
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { deathAges: { partnerA: 95, partnerB: 97 } },
    });
    // A December 2026 balance date's opening year is 2027. Partner B, born 1987, dies last, at 97 in 2084.
    expect(
      scenarioLimits(householdProfile, scenario).oneTimeEvents.oneTimeCostYear,
    ).toEqual({
      min: 2027,
      max: 2084,
    });
  });
});
