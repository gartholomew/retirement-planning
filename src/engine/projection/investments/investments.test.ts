import { describe, expect, test } from "vitest";
import {
  bothDyingIn,
  bothRetired,
  exampleHouseholdProfileWith,
  newScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("a shortfall", () => {
  test("draws non-registered, then RRSP, then TFSA, each from both partners in proportion to their balances", () => {
    const householdProfile = exampleHouseholdProfileWith(bothRetired, {
      balanceDate: { year: 2026, month: 12 },
      people: {
        partnerA: {
          nonRegistered: { balance: 30_000 },
          rrsp: { balance: 10_000 },
          tfsa: { balance: 50_000 },
        },
        partnerB: {
          nonRegistered: { balance: 10_000 },
          rrsp: { balance: 30_000 },
          tfsa: { balance: 50_000 },
        },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    const [y2027] = runScenario(householdProfile, scenario).years;
    // All $40,000 of non-registered, then $20,000 of the $40,000 in RRSPs, split 10:30. $5,000 and
    // $15,000 are too little income for either person to owe tax.
    expect(y2027?.people.partnerA).toMatchObject({
      nonRegistered: { withdrawals: 30_000, end: 0 },
      rrsp: { withdrawals: 5_000, end: 5_000 },
      tfsa: { withdrawals: 0 },
    });
    expect(y2027?.people.partnerB).toMatchObject({
      nonRegistered: { withdrawals: 10_000, end: 0 },
      rrsp: { withdrawals: 15_000, end: 15_000 },
      tfsa: { withdrawals: 0 },
    });
  });

  test("that empties an account leaves it at exactly $0 from then on", () => {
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
    const [, y2028, y2029] = runScenario(householdProfile, scenario).years;
    // 2027's $62,400 of spending leaves about $60,700, and half a year's return on that is less than 2028's $64,896.
    const emptied = { nonRegistered: { end: 0 }, tfsa: { end: 0 } };
    expect(y2028?.people.partnerA).toMatchObject(emptied);
    expect(y2028?.people.partnerB).toMatchObject(emptied);
    const empty = {
      start: 0,
      contributions: 0,
      return: 0,
      withdrawals: 0,
      end: 0,
    };
    const stillEmpty = { nonRegistered: empty, tfsa: empty };
    expect(y2029?.people.partnerA).toMatchObject(stillEmpty);
    expect(y2029?.people.partnerB).toMatchObject(stillEmpty);
  });
});
