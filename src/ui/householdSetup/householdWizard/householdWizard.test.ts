import { describe, expect, test } from "vitest";
import {
  householdWizard,
  type HouseholdSetupStep,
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

describe("a field's mark", () => {
  test("shows a missing field only once missing fields are marked", () => {
    const refusalAtName = (missingFieldsMarked: boolean) =>
      householdWizard(
        { currentStep: "Ages and pay", missingFieldsMarked },
        topics,
        [nameMissing],
      ).refusalAt("people.first.name");
    expect(refusalAtName(false)).toBeUndefined();
    expect(refusalAtName(true)).toBe("Enter a first name or nickname");
  });

  test("shows a refusal other than a missing field before missing fields are marked", () => {
    const wizard = householdWizard(
      { currentStep: "Spending", missingFieldsMarked: false },
      topics,
      [spendingBelowZero],
    );
    expect(wizard.refusalAt("spendingWhileWorking")).toBe("At least 0");
  });
});

describe('"Next"', () => {
  test("continues from a step with no refusals, even when another step has one", () => {
    const wizard = householdWizard(
      { currentStep: "Ages and pay", missingFieldsMarked: false },
      topics,
      [spendingBelowZero],
    );
    expect(wizard.next()).toEqual({
      currentStep: "CPP and OAS",
      missingFieldsMarked: false,
    });
  });

  test("stays on a step with a missing field and marks it", () => {
    const wizard = householdWizard(
      { currentStep: "Ages and pay", missingFieldsMarked: false },
      topics,
      [nameMissing],
    );
    expect(wizard.next()).toEqual({
      currentStep: "Ages and pay",
      missingFieldsMarked: true,
    });
  });

  test("stays on a step whose only refusal isn't a missing field", () => {
    const wizard = householdWizard(
      { currentStep: "Spending", missingFieldsMarked: false },
      topics,
      [spendingBelowZero],
    );
    expect(wizard.next().currentStep).toBe("Spending");
  });

  test("leaves the next step's missing fields unmarked", () => {
    const wizard = householdWizard(
      { currentStep: "Ages and pay", missingFieldsMarked: true },
      topics,
      [],
    );
    expect(wizard.next()).toEqual({
      currentStep: "CPP and OAS",
      missingFieldsMarked: false,
    });
  });
});

describe("going straight to a step", () => {
  test("leaves its missing fields unmarked", () => {
    const wizard = householdWizard(
      { currentStep: "Spending", missingFieldsMarked: true },
      topics,
      [],
    );
    expect(wizard.goTo("Ages and pay")).toEqual({
      currentStep: "Ages and pay",
      missingFieldsMarked: false,
    });
  });
});

describe('the step "Back" goes to', () => {
  const previousStepFrom = (currentStep: HouseholdSetupStep) =>
    householdWizard({ currentStep, missingFieldsMarked: false }, topics, [])
      .previousStep;

  test("is the step before the current one", () => {
    expect(previousStepFrom("Review")).toBe("Spending");
  });

  test("is undefined on the first step", () => {
    expect(previousStepFrom("Ages and pay")).toBeUndefined();
  });
});

describe("a step's refusals", () => {
  test("are those of the fields it asks for", () => {
    const wizard = householdWizard(
      { currentStep: "Review", missingFieldsMarked: false },
      topics,
      [
        { path: "people.first.born", reason: { kind: "under18" } },
        {
          path: "people.second.yearsAbroad",
          reason: { kind: "tooManyYearsAbroad", yearsSince18: 20 },
        },
        {
          path: "people.first.tfsa.statedContributionRoom",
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
      { currentStep: "Review", missingFieldsMarked: false },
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
      { currentStep: "Review", missingFieldsMarked: false },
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
      { currentStep: "Review", missingFieldsMarked: false },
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
