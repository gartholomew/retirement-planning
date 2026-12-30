import { describe, expect, test } from "vitest";
import {
  bothRetired,
  bothRetiringIn,
  bothWorking,
  contributionRoomFieldsWith,
  exampleHouseholdProfileWith,
  newScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import {
  openingInvestments,
  projectInvestments,
} from "@/engine/projection/investments";
import { runScenario } from "@/engine/projection/runScenario";
import { scenarioYears } from "@/engine/projection/scenarioYear";

describe("an account", () => {
  test("earns the investment return, compounded over the opening year's months", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 6 },
      // No pay and no spending, so nothing is contributed or withdrawn.
      spendingWhileWorking: 0,
      people: {
        partnerA: { pay: 0, rrsp: { balance: 100_000 } },
        partnerB: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      ...bothRetiringIn(2050),
      assumptions: { investmentReturn: 0.1025, inflation: 0 },
    });
    const [y2026, y2027] = runScenario(householdProfile, scenario).years;
    // July to December, half a year: 1.1025^0.5 = 1.05.
    expect(y2026?.people.partnerA.rrsp.start).toBe(100_000);
    expect(y2026?.people.partnerA.rrsp.return).toBeCloseTo(5_000);
    expect(y2026?.people.partnerA.rrsp.end).toBeCloseTo(105_000);
    // 10.25% of $105,000
    expect(y2027?.people.partnerA.rrsp.start).toBeCloseTo(105_000);
    expect(y2027?.people.partnerA.rrsp.return).toBeCloseTo(10_762.5);
  });

  test("earns half the year's return on the year's contributions, which land mid-year", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      spendingWhileWorking: 0,
      people: {
        partnerA: {
          pay: 20_000,
          rrsp: { balance: 100_000, ...contributionRoomFieldsWith(20_000) },
        },
        partnerB: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      ...bothRetiringIn(2050),
      assumptions: { investmentReturn: 0.1025, inflation: 0, wageGrowth: 0 },
    });
    const [y2027] = scenarioYears(householdProfile, scenario).map(
      (scenarioYear) =>
        projectInvestments(
          openingInvestments(householdProfile),
          scenarioYear,
          0,
        ),
    );
    const rrsp = y2027?.accountYears.partnerA.rrsp;
    expect(rrsp?.contributions).toBe(20_000);
    // 10.25% of $100,000, and half a year's 5% of $20,000.
    expect(rrsp?.return).toBeCloseTo(11_250);
    expect(rrsp?.end).toBeCloseTo(131_250);
  });

  test("earns the return for half the opening year's months on its contributions", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 6 },
      spendingWhileWorking: 0,
      people: {
        partnerA: {
          pay: 40_000,
          rrsp: { balance: 100_000, ...contributionRoomFieldsWith(20_000) },
        },
        partnerB: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      ...bothRetiringIn(2050),
      assumptions: { investmentReturn: 0.1025 },
    });
    const [y2026] = scenarioYears(householdProfile, scenario).map(
      (scenarioYear) =>
        projectInvestments(
          openingInvestments(householdProfile),
          scenarioYear,
          0,
        ),
    );
    const rrsp = y2026?.accountYears.partnerA.rrsp;
    // July to December: 6/12 × $40,000
    expect(rrsp?.contributions).toBe(20_000);
    // 5% of $100,000 over the six months, and 1.1025^0.25 − 1 = √1.05 − 1 ≈ 2.4695% of $20,000 over three.
    expect(rrsp?.return).toBeCloseTo(5_493.9, 1);
  });

  test("loses half the year's return on the year's withdrawals, which come out mid-year", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: {
          partnerA: {
            nonRegistered: { balance: 100_000 },
          },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, {
      levers: { retirementSpending: 104_000 },
      assumptions: { investmentReturn: 0.1025, inflation: 0 },
    });
    const [y2027] = runScenario(householdProfile, scenario).years;
    const nonRegistered = y2027?.people.partnerA.nonRegistered;
    // $104,000 is within the $105,000 the account holds mid-year.
    expect(nonRegistered?.withdrawals).toBe(104_000);
    // 10.25% of $100,000, less half a year's 5% of $104,000.
    expect(nonRegistered?.return).toBeCloseTo(5_050);
    expect(nonRegistered?.end).toBeCloseTo(1_050);
  });
});
