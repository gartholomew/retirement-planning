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

// Aged 71 at the start of 2027, whose RRIF factor is 5.28%.
const bornIn1955 = { born: { year: 1955, month: 6 } };

describe("a RRIF minimum", () => {
  // Born in 1965, so they turn 65 in 2030 and 71 in 2036.
  test.each([
    {
      retirement: "retired before turning 65",
      plannedRetirementYear: 2028,
      firstMinimumYear: 2031,
    },
    {
      retirement: "retired after turning 65",
      plannedRetirementYear: 2033,
      firstMinimumYear: 2034,
    },
    // Later than the scenario limits allow.
    {
      retirement: "still working at 71",
      plannedRetirementYear: 2040,
      firstMinimumYear: 2037,
    },
  ])(
    "starts in $firstMinimumYear, the year after conversion, for someone who $retirement",
    ({ plannedRetirementYear, firstMinimumYear }) => {
      const householdProfile = exampleHouseholdProfileWith({
        balanceDate: { year: 2026, month: 12 },
        people: {
          partnerA: {
            born: { year: 1965, month: 6 },
            isRetired: false,
            rrsp: { balance: 500_000 },
          },
        },
      });
      const scenario = newScenarioWith(householdProfile, {
        levers: { people: { partnerA: { plannedRetirementYear } } },
      });
      const { years } = runScenario(householdProfile, scenario);
      expect(
        years.find(({ people }) => people.partnerA.rrifMinimum > 0)?.year,
      ).toBe(firstMinimumYear);
    },
  );

  test("starts the year after they turn 65 for someone already retired at the balance date", () => {
    const householdProfile = exampleHouseholdProfileWith(bothRetired, {
      balanceDate: { year: 2028, month: 12 },
      people: {
        partnerA: {
          born: { year: 1965, month: 6 },
          rrsp: { balance: 500_000 },
        },
      },
    });
    const { years } = runScenario(
      householdProfile,
      newScenarioWith(householdProfile),
    );
    expect(
      years.find(({ people }) => people.partnerA.rrifMinimum > 0)?.year,
    ).toBe(2031);
  });

  test("is the RRIF's value times the RRIF factor for the person's age, both at the start of the year", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: {
          partnerA: {
            // A January birthday tells the age at the start of the year from the age reached in it.
            born: { year: 1955, month: 1 },
            rrsp: { balance: 100_000 },
            nonRegistered: { balance: 1_000_000 },
          },
          // A much younger partner, whose age doesn't count.
          partnerB: { born: { year: 1980, month: 6 } },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, {
      assumptions: { investmentReturn: 0.1025 },
    });
    const [y2027, y2028] = runScenario(householdProfile, scenario).years;
    // Aged 71 and then 72 at the start of the year: 5.28% and 5.40%.
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/t4rsp-t4rif-information-returns/payments/chart-prescribed-factors.html
    expect(y2027?.people.partnerA.rrifMinimum).toBeCloseTo(5_280);
    expect(y2027?.people.partnerA.rrsp.withdrawals).toBeCloseTo(5_280);
    // $100,000 earns 10.25%, less $5,280 that forgoes half a year's 5%: $104,706.
    expect(y2028?.people.partnerA.rrsp.start).toBeCloseTo(104_706);
    expect(y2028?.people.partnerA.rrifMinimum).toBeCloseTo(5_654.12);
  });

  test("is scaled to the opening year's months", () => {
    const householdProfile = exampleHouseholdProfileWith(bothRetired, {
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: {
          born: { year: 1954, month: 6 },
          rrsp: { balance: 100_000 },
        },
      },
    });
    const [y2026] = runScenario(
      householdProfile,
      newScenarioWith(householdProfile),
    ).years;
    // Aged 71 at the start of 2026: October to December's 3/12 of 5.28%.
    expect(y2026?.people.partnerA.rrifMinimum).toBeCloseTo(1_320);
  });

  test("pays spending before anything is drawn from non-registered", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: {
          partnerA: {
            ...bornIn1955,
            rrsp: { balance: 1_000_000 },
            nonRegistered: { balance: 100_000 },
          },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    const [y2027] = scenarioYears(householdProfile, scenario).map(
      (scenarioYear) =>
        projectInvestments(
          openingInvestments(householdProfile),
          scenarioYear,
          0,
        ),
    );
    // 5.28% of $1,000,000, and the $7,200 of spending it doesn't cover.
    expect(y2027?.accountYears.partnerA.rrsp.withdrawals).toBeCloseTo(52_800);
    expect(y2027?.accountYears.partnerA.nonRegistered.withdrawals).toBeCloseTo(
      7_200,
    );
  });

  test("beyond spending goes to TFSA contribution room, then to non-registered, split by each person's cash income and RRIF minimum", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: {
          partnerA: {
            ...bornIn1955,
            rrsp: { balance: 1_000_000 },
            tfsa: contributionRoomFieldsWith(0),
          },
          partnerB: {
            ...bornIn1955,
            rrsp: { balance: 500_000 },
            tfsa: contributionRoomFieldsWith(0),
          },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, {
      levers: { retirementSpending: 30_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    const [y2027] = scenarioYears(householdProfile, scenario).map(
      (scenarioYear) =>
        projectInvestments(
          openingInvestments(householdProfile),
          scenarioYear,
          0,
        ),
    );
    // Minimums of $52,800 and $26,400 leave $49,200. 2027's TFSA dollar limit takes $7,500 each, and the other $34,200
    // splits 2:1.
    // https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
    const { partnerA, partnerB } = y2027?.accountYears ?? {};
    expect(partnerA?.tfsa.contributions).toBe(7_500);
    expect(partnerB?.tfsa.contributions).toBe(7_500);
    expect(partnerA?.nonRegistered.contributions).toBeCloseTo(22_800);
    expect(partnerB?.nonRegistered.contributions).toBeCloseTo(11_400);
  });
});

describe("a RRIF", () => {
  test("takes no contribution from the year its RRSP becomes one", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2028, month: 12 },
      spendingWhileWorking: 30_000,
      people: {
        // Turns 65 in 2030.
        partnerA: {
          born: { year: 1965, month: 6 },
          isRetired: true,
          rrsp: contributionRoomFieldsWith(1_000_000),
        },
        partnerB: { isRetired: false, pay: 200_000 },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      levers: {
        retirementSpending: 30_000,
        people: { partnerB: { plannedRetirementYear: 2050 } },
      },
    });
    const [y2029, y2030] = runScenario(householdProfile, scenario).years;
    expect(y2029?.people.partnerA.rrsp.contributions).toBeGreaterThan(0);
    expect(y2030?.people.partnerA.rrsp.contributions).toBe(0);
  });

  test("takes contributions until the retirement date of someone who works past 65", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2030, month: 12 },
      spendingWhileWorking: 30_000,
      people: {
        // Turned 65 in 2030.
        partnerA: {
          born: { year: 1965, month: 6 },
          isRetired: false,
          rrsp: contributionRoomFieldsWith(1_000_000),
        },
        partnerB: { isRetired: false, pay: 200_000 },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      levers: {
        retirementSpending: 30_000,
        people: {
          partnerA: { plannedRetirementYear: 2033 },
          partnerB: { plannedRetirementYear: 2050 },
        },
      },
    });
    const [, y2032, y2033] = runScenario(householdProfile, scenario).years;
    expect(y2032?.people.partnerA.rrsp.contributions).toBeGreaterThan(0);
    expect(y2033?.people.partnerA.rrsp.contributions).toBe(0);
  });

  test("that a shortfall empties holds exactly $0 from then on", () => {
    // Uneven balances, so splitting a withdrawal between the partners rounds.
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 12 },
        people: {
          partnerA: { ...bornIn1955, rrsp: { balance: 70_001 } },
          partnerB: { ...bornIn1955, rrsp: { balance: 13_337 } },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0.03, inflation: 0 },
    });
    const [, y2028, y2029] = runScenario(householdProfile, scenario).years;
    expect(y2028?.people.partnerA.rrsp.end).toBe(0);
    expect(y2028?.people.partnerB.rrsp.end).toBe(0);
    expect(y2029?.people.partnerA).toMatchObject({
      rrifMinimum: 0,
      rrsp: { start: 0, withdrawals: 0, end: 0 },
    });
  });

  // Adding the RRIF minimum and the shortfall withdrawal together before subtracting them would leave the first balance
  // a tiny fraction of a cent below $0, and the second above it.
  test.each([54_700, 50_300])(
    "of $%i that pays its RRIF minimum and everything left ends the year without a stray fraction of a cent",
    (balance) => {
      const householdProfile = exampleHouseholdProfileWith(
        bothRetired,
        noInvestments,
        {
          balanceDate: { year: 2026, month: 12 },
          people: { partnerA: { ...bornIn1955, rrsp: { balance } } },
        },
      );
      const scenario = newScenarioWith(householdProfile, {
        levers: { retirementSpending: 100_000 },
        assumptions: { investmentReturn: 0.03, inflation: 0 },
      });
      const [y2027] = runScenario(householdProfile, scenario).years;
      expect(y2027?.people.partnerA.rrifMinimum).toBeGreaterThan(0);
      expect(y2027?.people.partnerA.rrsp.end).toBe(0);
    },
  );
});

describe("a person's RRSP contribution room", () => {
  test("starts from the stated contribution room less the uncounted contributions", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: {
          rrsp: { statedContributionRoom: 1_500, uncountedContributions: 500 },
        },
      },
    });
    const [y2026] = runScenario(
      householdProfile,
      newScenarioWith(householdProfile),
    ).years;
    expect(y2026?.people.partnerA.rrsp.contributionRoom).toBe(1_000);
  });

  test("gains 18% of the year before's pay each 1 January", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 9 },
      // Spending is far above pay in every year, so nobody contributes.
      spendingWhileWorking: 200_000,
      people: {
        partnerA: { pay: 50_000, rrsp: contributionRoomFieldsWith(1_000) },
        partnerB: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(householdProfile, {
      levers: {
        retirementSpending: 150_000,
        people: {
          partnerA: { plannedRetirementYear: 2028 },
          partnerB: { plannedRetirementYear: 2050 },
        },
      },
      assumptions: { wageGrowth: 0.1 },
    });
    const [, y2027, y2028, y2029] = runScenario(
      householdProfile,
      scenario,
    ).years;
    // 18% of the $50,000 paid over all of 2026, not only of the three months the opening year covers.
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(10_000);
    // 18% of 2027's 1.1 × $50,000.
    expect(y2028?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(19_900);
    // Nothing for 2028, their first year without career pay.
    expect(y2029?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(19_900);
  });

  test("gains 18% of the balance date's year's pay when the projection starts the next year", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      people: {
        partnerA: { pay: 50_000, rrsp: contributionRoomFieldsWith(1_000) },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2027] = runScenario(householdProfile, scenario).years;
    // 18% × $50,000
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(10_000);
  });

  test("gains no more than the RRSP dollar limit, estimated with the scenario's wage growth", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      // Spending is far above pay in every year, so nobody contributes.
      spendingWhileWorking: 2_000_000,
      people: {
        partnerA: { pay: 500_000, rrsp: contributionRoomFieldsWith(0) },
        partnerB: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050), {
      assumptions: { wageGrowth: 0.05, inflation: 0 },
    });
    const [y2027, y2028, y2029] = runScenario(householdProfile, scenario).years;
    // CRA's published limits: $35,390 for 2027 and $36,390 for 2028.
    // https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBe(35_390);
    expect(y2028?.people.partnerA.rrsp.contributionRoom).toBe(71_780);
    // 2029's is 1.05 × $36,390 = $38,209.50, to the nearest $10.
    expect(y2029?.people.partnerA.rrsp.contributionRoom).toBe(109_990);
  });

  test("falls by the year's contributions", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 6 },
      spendingWhileWorking: 0,
      people: {
        partnerA: { pay: 40_000, rrsp: contributionRoomFieldsWith(25_000) },
        partnerB: { pay: 0 },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    let investments = openingInvestments(householdProfile);
    const [y2026, y2027] = scenarioYears(householdProfile, scenario).map(
      (scenarioYear) => {
        const investmentsYear = projectInvestments(
          investments,
          scenarioYear,
          0,
        );
        investments = investmentsYear.endInvestments;
        return investmentsYear;
      },
    );
    // July to December's pay: 6/12 × $40,000.
    expect(y2026?.accountYears.partnerA.rrsp.contributions).toBe(20_000);
    // $5,000 left, and 18% of 2026's $40,000.
    expect(y2027?.accountYears.partnerA.rrsp.contributionRoom).toBeCloseTo(
      12_200,
    );
  });

  test("stays below $0 for someone who contributed too much, so 1 January's addition starts from there", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 9 },
      spendingWhileWorking: 0,
      people: {
        partnerA: {
          pay: 90_000,
          rrsp: {
            statedContributionRoom: 5_000,
            uncountedContributions: 7_000,
          },
        },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026, y2027] = runScenario(householdProfile, scenario).years;
    // October to December's pay leaves a surplus, but this RRSP can't take any of it.
    expect(y2026?.people.partnerA.rrsp).toMatchObject({
      contributionRoom: -2_000,
      contributions: 0,
    });
    // $2,000 over, and 18% of 2026's $90,000: $16,200.
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(14_200);
  });

  test("gains 18% of the year before's pay in the opening year when the balance date is in February", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2027, month: 2 },
      people: {
        partnerA: {
          pay: 90_000,
          // Contributed $8,000 in January, more than the stated contribution room.
          rrsp: {
            statedContributionRoom: 5_000,
            uncountedContributions: 8_000,
          },
        },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050), {
      assumptions: { wageGrowth: 0 },
    });
    const [y2027] = runScenario(householdProfile, scenario).years;
    // $5,000 + 18% of 2026's $90,000 − $8,000
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(13_200);
  });

  test("counts the year before's pay a year of wage growth lower when the balance date is in January", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2027, month: 1 },
      people: {
        partnerA: { pay: 90_000, rrsp: contributionRoomFieldsWith(0) },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050), {
      assumptions: { wageGrowth: 0.031 },
    });
    const [y2027] = runScenario(householdProfile, scenario).years;
    // 18% of 2026's $87,294, to the nearest dollar.
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBeCloseTo(15_713, 0);
  });

  test("gains nothing in the opening year when the balance date is in January, for someone with no pay the year before", () => {
    const householdProfile = exampleHouseholdProfileWith(bothRetired, {
      balanceDate: { year: 2027, month: 1 },
      people: {
        partnerA: { pay: 0, rrsp: contributionRoomFieldsWith(1_000) },
      },
    });
    const [y2027] = runScenario(
      householdProfile,
      newScenarioWith(householdProfile),
    ).years;
    expect(y2027?.people.partnerA.rrsp.contributionRoom).toBe(1_000);
  });
});
