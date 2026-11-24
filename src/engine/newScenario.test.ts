import { describe, expect, test } from "vitest";
import { exampleProfileWith } from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/newScenario";
import { scenarioRefusals } from "@/engine/schema";

const balanceDate = { year: 2026, month: 9 };

describe("a new scenario", () => {
  test("solves for spending, retires each working person in the year they turn 65, and starts CPP and OAS at 65", () => {
    const profile = exampleProfileWith({
      balanceDate,
      spendingWhileWorking: 56_000,
      people: {
        first: { retired: false, born: { year: 1985, month: 3 } },
        second: { retired: false, born: { year: 1987, month: 8 } },
      },
    });
    const levers = {
      partTimeYears: 0,
      partTimePay: 0,
      cppStartAge: 65,
      oasStartAge: 65,
    };
    expect(newScenario(profile)).toEqual({
      headline: "sustainableSpending",
      // The household's spending while working, which, like retirement spending, leaves out the mortgage.
      retirementSpending: 56_000,
      people: {
        first: { plannedRetirementYear: 2050, ...levers },
        second: { plannedRetirementYear: 2052, ...levers },
      },
      // The default assumptions, and the placeholder death age.
      assumptions: {
        investmentReturn: 0.048,
        inflation: 0.021,
        wageGrowth: 0.031,
        survivorSpending: 0.7,
        nonRegisteredInterestShare: 0.55,
        deathAges: { first: 95, second: 95 },
        mortgageRenewalRate: 0.044,
        mortgagePrepaymentPrivilege: 0.15,
      },
      equityPayout: null,
      mortgagePrepayments: [],
      oneTimeCosts: [],
    });
  });

  test("gives someone already retired no retirement date", () => {
    const profile = exampleProfileWith({
      people: { first: { retired: true }, second: { retired: false } },
    });
    expect(newScenario(profile).people.first.plannedRetirementYear).toBeNull();
  });

  test("retires someone working who turns 65 this year or earlier in the first year allowed", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: {
        first: { retired: false, born: { year: 1961, month: 3 } },
        second: { retired: false, born: { year: 1958, month: 8 } },
      },
    });
    const { people } = newScenario(profile);
    // The year after the balance date's: the first turns 65 in 2026, the second in 2023.
    expect(people.first.plannedRetirementYear).toBe(2027);
    expect(people.second.plannedRetirementYear).toBe(2027);
  });

  test("raises a death age to the age reached in the balance date's year", () => {
    const profile = exampleProfileWith({
      balanceDate,
      people: { first: { retired: true, born: { year: 1929, month: 3 } } },
    });
    // Born 1929, 97 in 2026: past the placeholder's 95.
    expect(newScenario(profile).assumptions.deathAges.first).toBe(97);
  });

  test("holds retirement spending to its range", () => {
    const spending = (spendingWhileWorking: number) =>
      newScenario(exampleProfileWith({ spendingWhileWorking }))
        .retirementSpending;
    // Retirement spending's range is $30,000 to $150,000.
    expect(spending(20_000)).toBe(30_000);
    expect(spending(200_000)).toBe(150_000);
  });

  const testHouseholds = {
    "the example household": exampleProfileWith({}),
    "a large age gap": exampleProfileWith({
      people: {
        first: { born: { year: 1960, month: 5 }, retired: false },
        second: { born: { year: 1990, month: 1 } },
      },
    }),
    // Reaches 69 in the balance date's year, the oldest someone still working can be.
    "a partner working at 69": exampleProfileWith({
      balanceDate,
      people: { first: { born: { year: 1957, month: 12 }, retired: false } },
    }),
    "an already-retired partner": exampleProfileWith({
      people: { first: { retired: true } },
    }),
    "both retired": exampleProfileWith({
      people: { first: { retired: true }, second: { retired: true } },
    }),
    "no mortgage": exampleProfileWith({ mortgage: null }),
    "no employer shares": exampleProfileWith({
      people: { first: { employerShares: null } },
    }),
    "a December balance date": exampleProfileWith({
      balanceDate: { year: 2026, month: 12 },
    }),
  };

  test.each(Object.entries(testHouseholds))(
    "passes the scenario refusals with %s",
    (_household, profile) => {
      expect(scenarioRefusals(profile, newScenario(profile))).toEqual([]);
    },
  );
});
