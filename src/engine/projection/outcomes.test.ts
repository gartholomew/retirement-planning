import { describe, expect, test } from "vitest";
import {
  bothDyingIn,
  bothRetired,
  bothWorking,
  exampleHouseholdProfileWith,
  newScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("the year the money runs out", () => {
  test("is the first year a shortfall is more than the investments hold", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: { partnerA: { nonRegistered: { balance: 100_000 } } },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2029), {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    const { years, yearMoneyRunsOut } = runScenario(householdProfile, scenario);
    // $60,000 in 2027 leaves $40,000 for 2028's $60,000.
    expect(yearMoneyRunsOut).toBe(2028);
    expect(years[1]?.people.partnerA.nonRegistered).toMatchObject({
      withdrawals: 40_000,
      end: 0,
    });
  });

  test("is null when the investments reach $0 only at the last death", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: { partnerA: { nonRegistered: { balance: 120_000 } } },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2028), {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    // $60,000 in each of 2027 and 2028.
    expect(runScenario(householdProfile, scenario).yearMoneyRunsOut).toBeNull();
  });
});

describe("the lowest point", () => {
  test("is the smallest the investments are at a year's end, in today's dollars", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: { partnerA: { nonRegistered: { balance: 174_825 } } },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2028), {
      levers: { retirementSpending: 30_000 },
      assumptions: { investmentReturn: 0, inflation: 0.05 },
    });
    // Spending is 1.05 × $30,000 = $31,500 in 2027 and 1.05² × $30,000 = $33,075 in 2028, leaving $110,250: $100,000
    // in today's dollars.
    const { lowestPoint } = runScenario(householdProfile, scenario);
    expect(lowestPoint?.year).toBe(2028);
    expect(lowestPoint?.amount).toBeCloseTo(100_000);
  });

  test("leaves out the years before the first retirement date", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothWorking,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        spendingWhileWorking: 60_000,
        people: {
          partnerA: { pay: 0, nonRegistered: { balance: 400_000 } },
          partnerB: { pay: 0 },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2028), {
      levers: {
        retirementSpending: 30_000,
        people: {
          partnerA: { plannedRetirementYear: 2028 },
          partnerB: { plannedRetirementYear: 2028 },
        },
      },
      assumptions: { investmentReturn: 0.1025, inflation: 0 },
    });
    // 2027 ends at $378,000: $400,000 earning 10.25%, less $60,000 that forgoes half a year's 5%. 2028 ends at
    // $385,245: $378,000 earning 10.25%, less $30,000 that forgoes half a year's 5%.
    const { lowestPoint } = runScenario(householdProfile, scenario);
    expect(lowestPoint?.year).toBe(2028);
    expect(lowestPoint?.amount).toBeCloseTo(385_245);
  });

  test("is $0 in the year the money runs out", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: { partnerA: { nonRegistered: { balance: 100_000 } } },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2029), {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    // $60,000 in 2027 leaves $40,000 for 2028's $60,000.
    expect(runScenario(householdProfile, scenario).lowestPoint).toEqual({
      amount: 0,
      year: 2028,
    });
  });

  test("is exactly $0 in the year the money runs out when the investments earn a return", () => {
    // Uneven balances, so splitting a withdrawal between the partners rounds.
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: {
          partnerA: {
            nonRegistered: { balance: 70_001 },
            tfsa: { balance: 13_337 },
          },
          partnerB: {
            nonRegistered: { balance: 29_999 },
            tfsa: { balance: 7_123 },
          },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2029), {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0.03, inflation: 0.04 },
    });
    // 2027's $62,400 of spending leaves about $60,700, and half a year's return on that is less than 2028's $64,896.
    expect(runScenario(householdProfile, scenario).lowestPoint).toEqual({
      amount: 0,
      year: 2028,
    });
  });

  test("is null when the last death comes before the first retirement date", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking);
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2030), {
      levers: {
        people: {
          partnerA: { plannedRetirementYear: 2040 },
          partnerB: { plannedRetirementYear: 2040 },
        },
      },
    });
    expect(runScenario(householdProfile, scenario).lowestPoint).toBeNull();
  });
});

describe("what's left", () => {
  test("is the investments at the last death, in today's dollars, with their RRSP part", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: {
          partnerA: { nonRegistered: { balance: 174_825 } },
          partnerB: { rrsp: { balance: 22_050 } },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2028), {
      levers: { retirementSpending: 30_000 },
      assumptions: { investmentReturn: 0, inflation: 0.05 },
    });
    // Spending is 1.05 × $30,000 = $31,500 in 2027 and 1.05² × $30,000 = $33,075 in 2028, all from non-registered,
    // leaving $110,250 there and $22,050 in the RRSP: $100,000 and $20,000 in today's dollars.
    const { whatsLeft } = runScenario(householdProfile, scenario);
    expect(whatsLeft.amount).toBeCloseTo(120_000);
    expect(whatsLeft.rrsp).toBeCloseTo(20_000);
  });

  test("is the investments at the balance date when the last death is at its end", () => {
    const householdProfile = exampleHouseholdProfileWith(noInvestments, {
      balanceDate: { year: 2026, month: 12 },
      people: {
        partnerA: { nonRegistered: { balance: 10_000 } },
        partnerB: { rrsp: { balance: 20_000 } },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothDyingIn(2026));
    expect(runScenario(householdProfile, scenario)).toMatchObject({
      years: [],
      whatsLeft: { amount: 30_000, rrsp: 20_000 },
    });
  });
});
