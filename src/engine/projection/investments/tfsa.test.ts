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

describe("a person's TFSA contribution room", () => {
  test("starts from the stated contribution room less the uncounted contributions", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: {
          tfsa: { statedContributionRoom: 1_500, uncountedContributions: 500 },
        },
      },
    });
    const [y2026] = runScenario(
      householdProfile,
      newScenarioWith(householdProfile),
    ).years;
    expect(y2026?.people.partnerA.tfsa.contributionRoom).toBe(1_000);
  });

  test("gains the year's TFSA dollar limit each 1 January, estimated with the scenario's inflation", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 9 },
        // Enough non-registered to pay every year's spending, so no TFSA is touched.
        people: {
          partnerA: {
            tfsa: contributionRoomFieldsWith(1_000),
            nonRegistered: { balance: 1_000_000 },
          },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, {
      levers: { retirementSpending: 30_000 },
      assumptions: { inflation: 0.06, wageGrowth: 0 },
    });
    const [, y2027, y2028] = runScenario(householdProfile, scenario).years;
    // CRA's published limit for 2027 is $7,500.
    // https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
    expect(y2027?.people.partnerA.tfsa.contributionRoom).toBe(8_500);
    // The federal indexation factors to 2027 bring the rule's $5,000 to about $7,372. 6% more is about $7,814, so
    // 2028's limit is $8,000, to the nearest $500.
    // https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
    expect(y2028?.people.partnerA.tfsa.contributionRoom).toBe(16_500);
  });

  test("gets a withdrawal back the next 1 January, and not before", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothRetired,
      noInvestments,
      {
        balanceDate: { year: 2026, month: 9 },
        people: {
          partnerA: {
            tfsa: { balance: 500_000, ...contributionRoomFieldsWith(1_000) },
          },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, {
      levers: { retirementSpending: 40_000 },
      assumptions: { inflation: 0 },
    });
    const [y2026, y2027] = runScenario(householdProfile, scenario).years;
    // October to December's spending: 3/12 × $40,000.
    expect(y2026?.people.partnerA.tfsa).toMatchObject({
      withdrawals: 10_000,
      contributionRoom: 1_000,
    });
    // $1,000, the $10,000 withdrawn and 2027's limit of $7,500.
    expect(y2027?.people.partnerA.tfsa.contributionRoom).toBe(18_500);
  });

  test("falls by the year's contributions", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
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
    expect(y2026?.accountYears.partnerA.tfsa.contributions).toBe(20_000);
    // $5,000 left, and 2027's limit of $7,500.
    expect(y2027?.accountYears.partnerA.tfsa.contributionRoom).toBe(12_500);
  });

  test("stays below $0 for someone who contributed too much, so 1 January's addition starts from there", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 9 },
      spendingWhileWorking: 0,
      people: {
        partnerA: {
          pay: 90_000,
          rrsp: contributionRoomFieldsWith(0),
          tfsa: {
            statedContributionRoom: 5_000,
            uncountedContributions: 7_000,
          },
        },
        partnerB: { pay: 0, tfsa: contributionRoomFieldsWith(0) },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026, y2027] = runScenario(householdProfile, scenario).years;
    // October to December's pay leaves a surplus, but this TFSA can't take any of it.
    expect(y2026?.people.partnerA.tfsa).toMatchObject({
      contributionRoom: -2_000,
      contributions: 0,
    });
    // $2,000 over, and 2027's limit of $7,500.
    expect(y2027?.people.partnerA.tfsa.contributionRoom).toBe(5_500);
  });

  test("gains nothing in the opening year when the balance date is in January, since the stated contribution room already includes the year's TFSA dollar limit", () => {
    const householdProfile = exampleHouseholdProfileWith({
      balanceDate: { year: 2027, month: 1 },
      people: { partnerA: { tfsa: contributionRoomFieldsWith(1_000) } },
    });
    const [y2027] = runScenario(
      householdProfile,
      newScenarioWith(householdProfile),
    ).years;
    expect(y2027?.people.partnerA.tfsa.contributionRoom).toBe(1_000);
  });
});
