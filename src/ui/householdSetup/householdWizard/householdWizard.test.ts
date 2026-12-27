import { describe, expect, test } from "vitest";
import {
  householdWizard,
  type HouseholdSetupTopic,
} from "@/ui/householdSetup/householdWizard";

const topics: HouseholdSetupTopic[] = [
  "Ages and pay",
  "CPP and OAS",
  "Savings",
  "Spending",
];

const nameMissing = {
  path: "people.first.name",
  reason: { kind: "missing", field: "name" },
} as const;
const spendingBelowZero = {
  path: "spendingWhileWorking",
  reason: { kind: "belowMinimum", minimum: 0 },
} as const;

const amountsNotUsed = {
  path: "people.second.rrsp.contributionRoomLeft",
  reason: { kind: "amountsNotUsed" },
} as const;

describe("a field's mark", () => {
  test('shows a missing field only once "Next" has been blocked', () => {
    const refusalAtName = (wasNextBlocked: boolean) =>
      householdWizard({ currentStep: 0, wasNextBlocked }, topics, [
        nameMissing,
      ]).refusalAt("people.first.name");
    expect(refusalAtName(false)).toBeUndefined();
    expect(refusalAtName(true)).toBe("Enter a first name or nickname");
  });

  test('shows that amounts in "Work it out" aren\'t used only once "Next" has been blocked', () => {
    const refusalAtContributionRoomLeft = (wasNextBlocked: boolean) =>
      householdWizard({ currentStep: 2, wasNextBlocked }, topics, [
        amountsNotUsed,
      ]).refusalAt("people.second.rrsp.contributionRoomLeft");
    expect(refusalAtContributionRoomLeft(false)).toBeUndefined();
    expect(refusalAtContributionRoomLeft(true)).toBe(
      'Finish or close "Work it out"',
    );
  });

  test('shows a refused value before "Next" has been blocked', () => {
    const wizard = householdWizard(
      { currentStep: 3, wasNextBlocked: false },
      topics,
      [spendingBelowZero],
    );
    expect(wizard.refusalAt("spendingWhileWorking")).toBe("At least 0");
  });
});

describe('"Next"', () => {
  test('stays on a step with amounts in "Work it out" that aren\'t used', () => {
    const wizard = householdWizard(
      { currentStep: 2, wasNextBlocked: false },
      topics,
      [amountsNotUsed],
    );
    expect(wizard.next()).toEqual({ currentStep: 2, wasNextBlocked: true });
  });

  test("continues from a step with no refusals, even when another step has one", () => {
    const wizard = householdWizard(
      { currentStep: 0, wasNextBlocked: false },
      topics,
      [spendingBelowZero],
    );
    expect(wizard.next()).toEqual({
      currentStep: 1,
      wasNextBlocked: false,
    });
  });

  test("stays on a step with a missing field and marks it", () => {
    const wizard = householdWizard(
      { currentStep: 0, wasNextBlocked: false },
      topics,
      [nameMissing],
    );
    expect(wizard.next()).toEqual({
      currentStep: 0,
      wasNextBlocked: true,
    });
  });

  test("stays on a step whose only refusal isn't a missing field", () => {
    const wizard = householdWizard(
      { currentStep: 3, wasNextBlocked: false },
      topics,
      [spendingBelowZero],
    );
    expect(wizard.next().currentStep).toBe(3);
  });

  test("leaves the next step's missing fields unmarked", () => {
    const wizard = householdWizard(
      { currentStep: 0, wasNextBlocked: true },
      topics,
      [],
    );
    expect(wizard.next()).toEqual({
      currentStep: 1,
      wasNextBlocked: false,
    });
  });
});

describe("going straight to a step", () => {
  test("leaves its missing fields unmarked", () => {
    const wizard = householdWizard(
      { currentStep: 3, wasNextBlocked: true },
      topics,
      [],
    );
    expect(wizard.goTo(0)).toEqual({
      currentStep: 0,
      wasNextBlocked: false,
    });
  });
});

describe("a step's refusals", () => {
  test("are those of the fields it asks for", () => {
    const wizard = householdWizard(
      { currentStep: 4, wasNextBlocked: false },
      topics,
      [
        { path: "people.first.born", reason: { kind: "under18" } },
        {
          path: "people.second.yearsAbroad",
          reason: { kind: "tooManyYearsAbroad", yearsSince18: 20 },
        },
        {
          path: "people.first.tfsa.contributionRoomLeft",
          reason: {
            kind: "aboveTotalTfsaDollarLimit",
            totalTfsaDollarLimit: 109_000,
          },
        },
        spendingBelowZero,
      ],
    );
    expect(wizard.refusalsIn("Ages and pay")).toEqual([
      { partner: "first", text: "Must be 18 or older" },
    ]);
    expect(wizard.refusalsIn("CPP and OAS")).toEqual([
      { partner: "second", text: "At most 20" },
    ]);
    expect(wizard.refusalsIn("Savings")).toEqual([
      { partner: "first", text: "At most $109,000" },
    ]);
    expect(wizard.refusalsIn("Spending")).toEqual([
      { partner: null, text: "At least 0" },
    ]);
  });

  test("include a missing field that isn't marked", () => {
    const wizard = householdWizard(
      { currentStep: 4, wasNextBlocked: false },
      topics,
      [nameMissing],
    );
    expect(wizard.refusalsIn("Ages and pay")).toEqual([
      { partner: "first", text: "Enter a first name or nickname" },
    ]);
  });

  test("list the first person's before the second person's", () => {
    // The engine gives every missing field before any other refusal, so the two people's refusals arrive mixed.
    const wizard = householdWizard(
      { currentStep: 4, wasNextBlocked: false },
      topics,
      [
        nameMissing,
        {
          path: "people.second.pay",
          reason: { kind: "missing", field: "pay" },
        },
        { path: "people.first.born", reason: { kind: "under18" } },
      ],
    );
    expect(
      wizard.refusalsIn("Ages and pay").map(({ partner }) => partner),
    ).toEqual(["first", "first", "second"]);
  });

  test("give a field refused twice only its last refusal", () => {
    // 100.5 years abroad is refused as not a whole number, and as more than the years since turning 18.
    const wizard = householdWizard(
      { currentStep: 4, wasNextBlocked: false },
      topics,
      [
        { path: "people.first.yearsAbroad", reason: { kind: "notWhole" } },
        {
          path: "people.first.yearsAbroad",
          reason: { kind: "tooManyYearsAbroad", yearsSince18: 20 },
        },
      ],
    );
    expect(wizard.refusalsIn("CPP and OAS")).toEqual([
      { partner: "first", text: "At most 20" },
    ]);
  });
});
