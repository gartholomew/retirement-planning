import { describe, expect, test } from "vitest";
import {
  bothRetired,
  contributionRoomFieldsWith,
  exampleProfileWith,
  newScenarioWith,
  noInvestments,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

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
      const profile = exampleProfileWith({
        balanceDate: { year: 2026, month: 12 },
        people: {
          partnerA: {
            born: { year: 1965, month: 6 },
            isRetired: false,
            rrsp: { balance: 500_000 },
          },
        },
      });
      const scenario = newScenarioWith(profile, {
        levers: { people: { partnerA: { plannedRetirementYear } } },
      });
      const { years } = runScenario(profile, scenario);
      expect(
        years.find(({ people }) => people.partnerA.rrifMinimum > 0)?.year,
      ).toBe(firstMinimumYear);
    },
  );

  test("starts the year after they turn 65 for someone already retired at the balance date", () => {
    const profile = exampleProfileWith(bothRetired, {
      balanceDate: { year: 2028, month: 12 },
      people: {
        partnerA: {
          born: { year: 1965, month: 6 },
          rrsp: { balance: 500_000 },
        },
      },
    });
    const { years } = runScenario(profile, newScenarioWith(profile));
    expect(
      years.find(({ people }) => people.partnerA.rrifMinimum > 0)?.year,
    ).toBe(2031);
  });

  test("is the RRIF's value times the RRIF factor for the person's age, both at the start of the year", () => {
    const profile = exampleProfileWith(bothRetired, noInvestments, {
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
    });
    const scenario = newScenarioWith(profile, {
      assumptions: { investmentReturn: 0.1025 },
    });
    const [y2027, y2028] = runScenario(profile, scenario).years;
    // Aged 71 and then 72 at the start of the year: 5.28% and 5.40%.
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/t4rsp-t4rif-information-returns/payments/chart-prescribed-factors.html
    expect(y2027?.people.partnerA.rrifMinimum).toBeCloseTo(5_280);
    expect(y2027?.people.partnerA.rrsp.withdrawals).toBeCloseTo(5_280);
    // $100,000 earns 10.25%, less $5,280 that forgoes half a year's 5%: $104,706.
    expect(y2028?.people.partnerA.rrsp.start).toBeCloseTo(104_706);
    expect(y2028?.people.partnerA.rrifMinimum).toBeCloseTo(5_654.12);
  });

  test("is scaled to the opening year's months", () => {
    const profile = exampleProfileWith(bothRetired, {
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: {
          born: { year: 1954, month: 6 },
          rrsp: { balance: 100_000 },
        },
      },
    });
    const [y2026] = runScenario(profile, newScenarioWith(profile)).years;
    // Aged 71 at the start of 2026: October to December's 3/12 of 5.28%.
    expect(y2026?.people.partnerA.rrifMinimum).toBeCloseTo(1_320);
  });

  test("pays spending before anything is drawn from non-registered", () => {
    const profile = exampleProfileWith(bothRetired, noInvestments, {
      balanceDate: { year: 2026, month: 12 },
      people: {
        partnerA: {
          ...bornIn1955,
          rrsp: { balance: 1_000_000 },
          nonRegistered: { balance: 100_000 },
        },
      },
    });
    const scenario = newScenarioWith(profile, {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    // 5.28% of $1,000,000, and the $7,200 of spending it doesn't cover.
    expect(y2027?.people.partnerA.rrsp.withdrawals).toBeCloseTo(52_800);
    expect(y2027?.people.partnerA.nonRegistered.withdrawals).toBeCloseTo(7_200);
  });

  test("beyond spending goes to TFSA contribution room, then to non-registered, split by each person's cash income and RRIF minimum", () => {
    const profile = exampleProfileWith(bothRetired, noInvestments, {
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
    });
    const scenario = newScenarioWith(profile, {
      levers: { retirementSpending: 30_000 },
      assumptions: { investmentReturn: 0, inflation: 0 },
    });
    const [y2027] = runScenario(profile, scenario).years;
    // Minimums of $52,800 and $26,400 leave $49,200. 2027's TFSA dollar limit takes $7,500 each, and the other $34,200
    // splits 2:1.
    // https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
    const { partnerA, partnerB } = y2027?.people ?? {};
    expect(partnerA?.tfsa.contributions).toBe(7_500);
    expect(partnerB?.tfsa.contributions).toBe(7_500);
    expect(partnerA?.nonRegistered.contributions).toBeCloseTo(22_800);
    expect(partnerB?.nonRegistered.contributions).toBeCloseTo(11_400);
  });
});

describe("a RRIF", () => {
  test("takes no contribution from the year its RRSP becomes one", () => {
    const profile = exampleProfileWith({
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
    const scenario = newScenarioWith(profile, {
      levers: {
        retirementSpending: 30_000,
        people: { partnerB: { plannedRetirementYear: 2050 } },
      },
    });
    const [y2029, y2030] = runScenario(profile, scenario).years;
    expect(y2029?.people.partnerA.rrsp.contributions).toBeGreaterThan(0);
    expect(y2030?.people.partnerA.rrsp.contributions).toBe(0);
  });

  test("takes contributions until the retirement date of someone who works past 65", () => {
    const profile = exampleProfileWith({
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
    const scenario = newScenarioWith(profile, {
      levers: {
        retirementSpending: 30_000,
        people: {
          partnerA: { plannedRetirementYear: 2033 },
          partnerB: { plannedRetirementYear: 2050 },
        },
      },
    });
    const [, y2032, y2033] = runScenario(profile, scenario).years;
    expect(y2032?.people.partnerA.rrsp.contributions).toBeGreaterThan(0);
    expect(y2033?.people.partnerA.rrsp.contributions).toBe(0);
  });

  test("that a shortfall empties holds exactly $0 from then on", () => {
    // Uneven balances, so splitting a withdrawal between the partners rounds.
    const profile = exampleProfileWith(bothRetired, noInvestments, {
      balanceDate: { year: 2026, month: 12 },
      people: {
        partnerA: { ...bornIn1955, rrsp: { balance: 70_001 } },
        partnerB: { ...bornIn1955, rrsp: { balance: 13_337 } },
      },
    });
    const scenario = newScenarioWith(profile, {
      levers: { retirementSpending: 60_000 },
      assumptions: { investmentReturn: 0.03, inflation: 0 },
    });
    const [, y2028, y2029] = runScenario(profile, scenario).years;
    expect(y2028?.people.partnerA.rrsp.end).toBe(0);
    expect(y2028?.people.partnerB.rrsp.end).toBe(0);
    expect(y2029?.people.partnerA).toMatchObject({
      rrifMinimum: 0,
      rrsp: { start: 0, withdrawals: 0, end: 0 },
    });
  });
});
