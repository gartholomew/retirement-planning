import { describe, expect, test } from "vitest";
import {
  bothRetiringIn,
  bothWorking,
  contributionRoomFieldsWith,
  exampleHouseholdProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import {
  openingInvestments,
  projectInvestments,
} from "@/engine/projection/investments";
import { runScenario } from "@/engine/projection/runScenario";
import { scenarioYears } from "@/engine/projection/scenarioYear";

describe("the saving order", () => {
  // July to December's pay is $20,000 and $30,000, and spending $10,000: a surplus of $40,000.
  const surplusOf40000 = {
    balanceDate: { year: 2026, month: 6 },
    spendingWhileWorking: 20_000,
    people: { partnerA: { pay: 40_000 }, partnerB: { pay: 60_000 } },
  };

  test("fills the RRSP contribution room of the person with the higher pay first", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothWorking,
      surplusOf40000,
      {
        people: {
          partnerA: { rrsp: contributionRoomFieldsWith(50_000) },
          partnerB: { rrsp: contributionRoomFieldsWith(30_000) },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026] = scenarioYears(householdProfile, scenario).map(
      (scenarioYear) =>
        projectInvestments(
          openingInvestments(householdProfile),
          scenarioYear,
          0,
        ),
    );
    expect(y2026?.accountYears.partnerA).toMatchObject({
      rrsp: { contributions: 10_000 },
      nonRegistered: { contributions: 0 },
    });
    expect(y2026?.accountYears.partnerB).toMatchObject({
      rrsp: { contributions: 30_000 },
      nonRegistered: { contributions: 0 },
    });
  });

  test("fills TFSA contribution room once all RRSP contribution room is full, split evenly", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothWorking,
      surplusOf40000,
      {
        people: {
          partnerA: {
            rrsp: contributionRoomFieldsWith(0),
            tfsa: contributionRoomFieldsWith(50_000),
          },
          partnerB: {
            rrsp: contributionRoomFieldsWith(10_000),
            tfsa: contributionRoomFieldsWith(50_000),
          },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026] = scenarioYears(householdProfile, scenario).map(
      (scenarioYear) =>
        projectInvestments(
          openingInvestments(householdProfile),
          scenarioYear,
          0,
        ),
    );
    // $30,000 left after the RRSP contribution room.
    expect(y2026?.accountYears.partnerA).toMatchObject({
      tfsa: { contributions: 15_000 },
      nonRegistered: { contributions: 0 },
    });
    expect(y2026?.accountYears.partnerB).toMatchObject({
      rrsp: { contributions: 10_000 },
      tfsa: { contributions: 15_000 },
      nonRegistered: { contributions: 0 },
    });
  });

  test("gives one person's TFSA more than half of its part of the surplus once the other person's TFSA contribution room is full", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothWorking,
      surplusOf40000,
      {
        people: {
          partnerA: {
            rrsp: contributionRoomFieldsWith(0),
            tfsa: contributionRoomFieldsWith(5_000),
          },
          partnerB: {
            rrsp: contributionRoomFieldsWith(0),
            tfsa: contributionRoomFieldsWith(50_000),
          },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026] = scenarioYears(householdProfile, scenario).map(
      (scenarioYear) =>
        projectInvestments(
          openingInvestments(householdProfile),
          scenarioYear,
          0,
        ),
    );
    expect(y2026?.accountYears.partnerA.tfsa.contributions).toBe(5_000);
    expect(y2026?.accountYears.partnerB.tfsa.contributions).toBe(35_000);
  });

  test("puts the rest of the surplus in non-registered once all RRSP and TFSA contribution room is full, split by each person's cash income and RRIF minimum", () => {
    const householdProfile = exampleHouseholdProfileWith(
      bothWorking,
      surplusOf40000,
      {
        people: {
          partnerA: {
            rrsp: contributionRoomFieldsWith(2_000),
            tfsa: contributionRoomFieldsWith(1_000),
          },
          partnerB: {
            rrsp: contributionRoomFieldsWith(3_000),
            tfsa: contributionRoomFieldsWith(4_000),
          },
        },
      },
    );
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026] = scenarioYears(householdProfile, scenario).map(
      (scenarioYear) =>
        projectInvestments(
          openingInvestments(householdProfile),
          scenarioYear,
          0,
        ),
    );
    // $30,000 left, split 20:30.
    expect(y2026?.accountYears.partnerA).toMatchObject({
      rrsp: { contributions: 2_000 },
      tfsa: { contributions: 1_000 },
      nonRegistered: { contributions: 12_000 },
    });
    expect(y2026?.accountYears.partnerB).toMatchObject({
      rrsp: { contributions: 3_000 },
      tfsa: { contributions: 4_000 },
      nonRegistered: { contributions: 18_000 },
    });
  });

  test("contributes $0 in a year with no surplus, no contribution room, no cash income and no RRIF minimum", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 6 },
      spendingWhileWorking: 0,
      people: {
        partnerA: {
          pay: 0,
          rrsp: contributionRoomFieldsWith(0),
          tfsa: contributionRoomFieldsWith(0),
        },
        partnerB: {
          pay: 0,
          rrsp: contributionRoomFieldsWith(0),
          tfsa: contributionRoomFieldsWith(0),
        },
      },
    });
    const [y2026] = runScenario(
      householdProfile,
      newScenarioWith(householdProfile),
    ).years;
    const nothingContributed = {
      rrsp: { contributions: 0 },
      tfsa: { contributions: 0 },
      nonRegistered: { contributions: 0 },
    };
    expect(y2026?.people.partnerA).toMatchObject(nothingContributed);
    expect(y2026?.people.partnerB).toMatchObject(nothingContributed);
  });
});
