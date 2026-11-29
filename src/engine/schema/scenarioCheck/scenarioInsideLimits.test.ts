import { describe, expect, test } from "vitest";
import {
  bothWorking,
  exampleProfileWith,
  fcacExampleMortgage,
  newScenarioWith,
  withFacts,
} from "@/engine/exampleHousehold.helpers.test";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import type { Scenario } from "@/engine/schema/scenario";
import {
  scenarioInsideLimits,
  scenarioRefusals,
  type KnockOnChange,
} from "@/engine/schema/scenarioCheck";

const september2026 = { year: 2026, month: 9 };
// Born in 1985, the first turns 65 in 2050 and 70 in 2055.
const working = exampleProfileWith(bothWorking, {
  people: { first: { born: { year: 1985, month: 3 }, pay: 72_000 } },
  balanceDate: september2026,
});
const firstRetired = withFacts(working, {
  people: { first: { retired: true } },
});

/** A scenario saved for one household profile, brought inside the limits of another. */
interface Case {
  name: string;
  profile: HouseholdProfile;
  scenario: Scenario;
  knockOnChanges: KnockOnChange[];
}

const cases: Case[] = [
  {
    name: "leaves someone newly retired no retirement date",
    profile: firstRetired,
    scenario: newScenarioWith(working, {
      people: { first: { plannedRetirementYear: 2040 } },
    }),
    knockOnChanges: [
      {
        path: ["people", "first", "plannedRetirementYear"],
        from: 2040,
        to: null,
      },
    ],
  },
  {
    name: "solves for spending once no one is working",
    profile: withFacts(firstRetired, {
      people: { second: { retired: true } },
    }),
    scenario: newScenarioWith(
      withFacts(working, { people: { second: { retired: true } } }),
      {
        headline: "earliestRetirementDate",
        people: { first: { plannedRetirementYear: 2040 } },
      },
    ),
    knockOnChanges: [
      {
        path: ["headline"],
        from: "earliestRetirementDate",
        to: "sustainableSpending",
      },
      {
        path: ["people", "first", "plannedRetirementYear"],
        from: 2040,
        to: null,
      },
    ],
  },
  {
    name: "gives someone working again a retirement date in the year they turn 65",
    profile: working,
    scenario: newScenarioWith(firstRetired, {
      people: { first: { plannedRetirementYear: null } },
    }),
    knockOnChanges: [
      {
        path: ["people", "first", "plannedRetirementYear"],
        from: null,
        to: 2050,
      },
    ],
  },
  {
    // Born in 1984 instead, the first turns 70 in 2054.
    name: "moves a retirement date past the year the person turns 70 to that year",
    profile: withFacts(working, {
      people: { first: { born: { year: 1984, month: 3 } } },
    }),
    scenario: newScenarioWith(working, {
      people: { first: { plannedRetirementYear: 2055 } },
    }),
    knockOnChanges: [
      {
        path: ["people", "first", "plannedRetirementYear"],
        from: 2055,
        to: 2054,
      },
    ],
  },
  {
    // Part-time pay is never more than career pay.
    name: "moves part-time pay above career pay to it",
    profile: withFacts(working, { people: { first: { pay: 50_000 } } }),
    scenario: newScenarioWith(working, {
      people: { first: { partTimeYears: 2, partTimePay: 60_000 } },
    }),
    knockOnChanges: [
      { path: ["people", "first", "partTimePay"], from: 60_000, to: 50_000 },
    ],
  },
  {
    // Every household's retirement spending is from $30,000 to $150,000.
    name: "moves retirement spending outside its limit to it",
    profile: working,
    scenario: newScenarioWith(working, { retirementSpending: 20_000 }),
    knockOnChanges: [
      { path: ["retirementSpending"], from: 20_000, to: 30_000 },
    ],
  },
  {
    // CPP starts from 60 to 70.
    name: "moves a CPP start age outside its limit to it",
    profile: working,
    scenario: newScenarioWith(working, {
      people: { first: { cppStartAge: 59 } },
    }),
    knockOnChanges: [
      { path: ["people", "first", "cppStartAge"], from: 59, to: 60 },
    ],
  },
  {
    // Born in 1985, the first reaches 42 in 2027.
    name: "moves a death age below the age reached in the balance date's year to it",
    profile: withFacts(working, { balanceDate: { year: 2027, month: 1 } }),
    scenario: newScenarioWith(working, {
      assumptions: { deathAges: { first: 41 } },
    }),
    knockOnChanges: [
      { path: ["assumptions", "deathAges", "first"], from: 41, to: 42 },
    ],
  },
  {
    // With a mortgage, the renewal rate is from 1% to 10%. Without one, it has no limit.
    name: "moves a renewal rate outside its limit to it once there's a mortgage",
    profile: withFacts(working, { mortgage: fcacExampleMortgage }),
    scenario: newScenarioWith(withFacts(working, { mortgage: null }), {
      assumptions: { mortgageRenewalRate: 0 },
    }),
    knockOnChanges: [
      { path: ["assumptions", "mortgageRenewalRate"], from: 0, to: 0.01 },
    ],
  },
];

describe("a scenario brought inside its scenario limits", () => {
  test.each(cases)("$name", ({ profile, scenario, knockOnChanges }) => {
    expect(scenarioInsideLimits(profile, scenario).knockOnChanges).toEqual(
      knockOnChanges,
    );
  });

  test("has no refusals left in any of those cases", () => {
    for (const { name, profile, scenario } of cases)
      expect(
        scenarioRefusals(
          profile,
          scenarioInsideLimits(profile, scenario).scenario,
        ),
        name,
      ).toEqual([]);
  });
});
