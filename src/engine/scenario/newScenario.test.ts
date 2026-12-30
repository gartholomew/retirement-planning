import { describe, expect, test } from "vitest";
import { exampleHouseholdProfile } from "@/engine/exampleHousehold";
import { defaultAssumptions } from "@/engine/defaultAssumptions";
import {
  bothWorking,
  exampleHouseholdProfileWith,
  testHouseholds,
} from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/scenario/newScenario";
import { scenarioRefusals } from "@/engine/scenario/scenarioCheck";

const balanceDate = { year: 2026, month: 9 };

describe("a new scenario", () => {
  test("solves for spending, retires each working person in the year they turn 65, and starts CPP and OAS at 65", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate,
      spendingWhileWorking: 56_000,
      people: {
        partnerA: { born: { year: 1985, month: 3 } },
        partnerB: { born: { year: 1987, month: 8 } },
      },
    });
    const personLevers = {
      partTimeYears: 0,
      partTimePay: 0,
      cppStartAge: 65,
      oasStartAge: 65,
    };
    // Leaves out the assumptions. "Takes … from the default assumptions" checks each default, and the death ages are a
    // shortcut until the planning-age table.
    expect(newScenario(householdProfile)).toMatchObject({
      levers: {
        solvedFor: "sustainableSpending",
        // The household's spending while working, which, like retirement spending, leaves out the mortgage.
        retirementSpending: 56_000,
        people: {
          partnerA: { plannedRetirementYear: 2050, ...personLevers },
          partnerB: { plannedRetirementYear: 2052, ...personLevers },
        },
      },
      oneTimeEvents: {
        equityPayout: null,
        mortgagePrepayments: [],
        oneTimeCosts: [],
      },
    });
  });

  test.each(Object.entries(defaultAssumptions))(
    "takes %s from the default assumptions",
    (assumption, { value }) => {
      expect(newScenario(exampleHouseholdProfile).assumptions).toHaveProperty(
        assumption,
        value,
      );
    },
  );

  test.each(Object.entries(testHouseholds))(
    "passes the scenario refusals with %s",
    (_household, { householdProfile }) => {
      expect(
        scenarioRefusals(householdProfile, newScenario(householdProfile)),
      ).toEqual([]);
    },
  );
});
