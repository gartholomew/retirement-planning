import { describe, expect, test } from "vitest";
import {
  bothRetiringIn,
  bothWorking,
  exampleProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("a person's RRSP room", () => {
  test("starts from the room left at the balance date", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: { first: { rrsp: { roomLeft: 1_000 } } },
    });
    const [y2026] = runScenario(profile, newScenarioWith(profile)).years;
    expect(y2026?.people.first.rrsp.room).toBe(1_000);
  });

  test("gains 18% of the year before's earned income each 1 January", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 9 },
      // Spending is far above pay in every year, so nobody contributes.
      spendingWhileWorking: 200_000,
      people: {
        first: { pay: 50_000, rrsp: { roomLeft: 1_000 } },
        second: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(profile, {
      levers: {
        retirementSpending: 150_000,
        people: {
          first: { plannedRetirementYear: 2028 },
          second: { plannedRetirementYear: 2050 },
        },
      },
      assumptions: { wageGrowth: 0.1 },
    });
    const [, y2027, y2028, y2029] = runScenario(profile, scenario).years;
    // 18% of the $50,000 paid over all of 2026, not only of the three months the opening year covers.
    expect(y2027?.people.first.rrsp.room).toBeCloseTo(10_000);
    // 18% of 2027's 1.1 × $50,000.
    expect(y2028?.people.first.rrsp.room).toBeCloseTo(19_900);
    // Nothing for 2028, their first year without career pay.
    expect(y2029?.people.first.rrsp.room).toBeCloseTo(19_900);
  });

  test("gains 18% of the balance date's year's earned income when the projection starts the next year", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      people: { first: { pay: 50_000, rrsp: { roomLeft: 1_000 } } },
    });
    const scenario = newScenarioWith(profile, bothRetiringIn(2050));
    const [y2027] = runScenario(profile, scenario).years;
    // 18% × $50,000
    expect(y2027?.people.first.rrsp.room).toBeCloseTo(10_000);
  });

  test("gains no more than the RRSP dollar limit, estimated with the scenario's wage growth", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      // Spending is far above pay in every year, so nobody contributes.
      spendingWhileWorking: 2_000_000,
      people: {
        first: { pay: 500_000, rrsp: { roomLeft: 0 } },
        second: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(profile, bothRetiringIn(2050), {
      assumptions: { wageGrowth: 0.05, inflation: 0 },
    });
    const [y2027, y2028, y2029] = runScenario(profile, scenario).years;
    // CRA's published limits: $35,390 for 2027 and $36,390 for 2028.
    // https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
    expect(y2027?.people.first.rrsp.room).toBe(35_390);
    expect(y2028?.people.first.rrsp.room).toBe(71_780);
    // 2029's is 1.05 × $36,390 = $38,209.50, to the nearest $10.
    expect(y2029?.people.first.rrsp.room).toBe(109_990);
  });

  test("falls by the year's contributions", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 6 },
      spendingWhileWorking: 0,
      people: {
        first: { pay: 40_000, rrsp: { roomLeft: 25_000 } },
        second: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(profile, bothRetiringIn(2050));
    const [y2026, y2027] = runScenario(profile, scenario).years;
    // July to December's pay: 6/12 × $40,000.
    expect(y2026?.people.first.rrsp.contributions).toBe(20_000);
    // $5,000 left, and 18% of 2026's $40,000.
    expect(y2027?.people.first.rrsp.room).toBeCloseTo(12_200);
  });
});
