import { describe, expect, test } from "vitest";
import {
  bothWorking,
  exampleProfileWith,
  testHouseholds,
} from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/scenario/newScenario";
import { scenarioRefusals } from "@/engine/scenario/scenarioCheck";

const balanceDate = { year: 2026, month: 9 };

describe("a new scenario", () => {
  test("solves for spending, retires each working person in the year they turn 65, and starts CPP and OAS at 65", () => {
    const profile = exampleProfileWith(bothWorking, {
      balanceDate,
      spendingWhileWorking: 56_000,
      people: {
        first: { born: { year: 1985, month: 3 } },
        second: { born: { year: 1987, month: 8 } },
      },
    });
    const personLevers = {
      partTimeYears: 0,
      partTimePay: 0,
      cppStartAge: 65,
      oasStartAge: 65,
    };
    // The default assumptions' figures are left out: they'll be tested beside their PAG 2026 source.
    expect(newScenario(profile)).toMatchObject({
      levers: {
        solvedFor: "sustainableSpending",
        // The household's spending while working, which, like retirement spending, leaves out the mortgage.
        retirementSpending: 56_000,
        people: {
          first: { plannedRetirementYear: 2050, ...personLevers },
          second: { plannedRetirementYear: 2052, ...personLevers },
        },
      },
      oneTimeEvents: {
        equityPayout: null,
        mortgagePrepayments: [],
        oneTimeCosts: [],
      },
    });
  });

  test.each(Object.entries(testHouseholds))(
    "passes the scenario refusals with %s",
    (_household, profile) => {
      expect(scenarioRefusals(profile, newScenario(profile))).toEqual([]);
    },
  );
});
