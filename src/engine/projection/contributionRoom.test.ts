import { describe, expect, test } from "vitest";
import {
  bothRetired,
  bothRetiringIn,
  bothWorking,
  contributionRoomFieldsWith,
  exampleProfileWith,
  newScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("a person's RRSP contribution room", () => {
  test("starts from the stated contribution room less the uncounted contributions", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: {
          rrsp: { statedContributionRoom: 1_500, uncountedContributions: 500 },
        },
      },
    });
    const [y2026] = runScenario(profile, newScenarioWith(profile)).years;
    expect(y2026?.people.partnerA.rrsp.contributionRoom).toBe(1_000);
  });

  test("gains 18% of the year before's earned income each 1 January", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 9 },
      // Spending is far above pay in every year, so nobody contributes.
      spendingWhileWorking: 200_000,
      people: {
        partnerA: { pay: 50_000, rrsp: contributionRoomFieldsWith(1_000) },
        partnerB: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(profile, {
      levers: {
        retirementSpending: 150_000,
        people: {
          partnerA: { plannedRetirementYear: 2028 },
          partnerB: { plannedRetirementYear: 2050 },
        },
      },
      assumptions: { wageGrowth: 0.1 },
    });
    const [, y2027, y2028, y2029] = runScenario(profile, scenario).years;
    // 18% of the $50,000 paid over all of 2026, not only of the three months the opening year covers.
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(10_000);
    // 18% of 2027's 1.1 × $50,000.
    expect(y2028?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(19_900);
    // Nothing for 2028, their first year without career pay.
    expect(y2029?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(19_900);
  });

  test("gains 18% of the balance date's year's earned income when the projection starts the next year", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      people: {
        partnerA: { pay: 50_000, rrsp: contributionRoomFieldsWith(1_000) },
      },
    });
    const scenario = newScenarioWith(profile, bothRetiringIn(2050));
    const [y2027] = runScenario(profile, scenario).years;
    // 18% × $50,000
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(10_000);
  });

  test("gains no more than the RRSP dollar limit, estimated with the scenario's wage growth", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      // Spending is far above pay in every year, so nobody contributes.
      spendingWhileWorking: 2_000_000,
      people: {
        partnerA: { pay: 500_000, rrsp: contributionRoomFieldsWith(0) },
        partnerB: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(profile, bothRetiringIn(2050), {
      assumptions: { wageGrowth: 0.05, inflation: 0 },
    });
    const [y2027, y2028, y2029] = runScenario(profile, scenario).years;
    // CRA's published limits: $35,390 for 2027 and $36,390 for 2028.
    // https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBe(35_390);
    expect(y2028?.people.partnerA.rrsp.contributionRoom).toBe(71_780);
    // 2029's is 1.05 × $36,390 = $38,209.50, to the nearest $10.
    expect(y2029?.people.partnerA.rrsp.contributionRoom).toBe(109_990);
  });

  test("falls by the year's contributions", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 6 },
      spendingWhileWorking: 0,
      people: {
        partnerA: { pay: 40_000, rrsp: contributionRoomFieldsWith(25_000) },
        partnerB: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(profile, bothRetiringIn(2050));
    const [y2026, y2027] = runScenario(profile, scenario).years;
    // July to December's pay: 6/12 × $40,000.
    expect(y2026?.people.partnerA.rrsp.contributions).toBe(20_000);
    // $5,000 left, and 18% of 2026's $40,000.
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(12_200);
  });
});

describe("a person's TFSA contribution room", () => {
  test("starts from the stated contribution room less the uncounted contributions", () => {
    const profile = exampleProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: {
          tfsa: { statedContributionRoom: 1_500, uncountedContributions: 500 },
        },
      },
    });
    const [y2026] = runScenario(profile, newScenarioWith(profile)).years;
    expect(y2026?.people.partnerA.tfsa.contributionRoom).toBe(1_000);
  });

  test("gains the year's TFSA dollar limit each 1 January, estimated with the scenario's inflation", () => {
    const profile = exampleProfileWith(bothRetired, noInvestments, {
      balanceDate: { year: 2026, month: 9 },
      // Enough non-registered to pay every year's spending, so no TFSA is touched.
      people: {
        partnerA: {
          tfsa: contributionRoomFieldsWith(1_000),
          nonRegistered: { balance: 1_000_000 },
        },
      },
    });
    const scenario = newScenarioWith(profile, {
      levers: { retirementSpending: 30_000 },
      assumptions: { inflation: 0.06, wageGrowth: 0 },
    });
    const [, y2027, y2028] = runScenario(profile, scenario).years;
    // CRA's published limit for 2027 is $7,500.
    // https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
    expect(y2027?.people.partnerA.tfsa.contributionRoom).toBe(8_500);
    // The federal indexation factors to 2027 bring the rule's $5,000 to about $7,372. 6% more is about $7,814, so
    // 2028's limit is $8,000, to the nearest $500.
    // https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
    expect(y2028?.people.partnerA.tfsa.contributionRoom).toBe(16_500);
  });

  test("gets a withdrawal back the next 1 January, and not before", () => {
    const profile = exampleProfileWith(bothRetired, noInvestments, {
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: {
          tfsa: { balance: 500_000, ...contributionRoomFieldsWith(1_000) },
        },
      },
    });
    const scenario = newScenarioWith(profile, {
      levers: { retirementSpending: 40_000 },
      assumptions: { inflation: 0 },
    });
    const [y2026, y2027] = runScenario(profile, scenario).years;
    // October to December's spending: 3/12 × $40,000.
    expect(y2026?.people.partnerA.tfsa).toMatchObject({
      withdrawals: 10_000,
      contributionRoom: 1_000,
    });
    // $1,000, the $10,000 withdrawn and 2027's limit of $7,500.
    expect(y2027?.people.partnerA.tfsa.contributionRoom).toBe(18_500);
  });

  test("falls by the year's contributions", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 6 },
      spendingWhileWorking: 0,
      people: {
        partnerA: {
          pay: 40_000,
          rrsp: contributionRoomFieldsWith(0),
          tfsa: contributionRoomFieldsWith(25_000),
        },
        partnerB: {
          pay: 0,
          rrsp: contributionRoomFieldsWith(0),
          tfsa: contributionRoomFieldsWith(0),
        },
      },
    });
    const scenario = newScenarioWith(profile, bothRetiringIn(2050));
    const [y2026, y2027] = runScenario(profile, scenario).years;
    // July to December's pay: 6/12 × $40,000.
    expect(y2026?.people.partnerA.tfsa.contributions).toBe(20_000);
    // $5,000 left, and 2027's limit of $7,500.
    expect(y2027?.people.partnerA.tfsa.contributionRoom).toBe(12_500);
  });
});
