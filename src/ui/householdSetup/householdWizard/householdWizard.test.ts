import { describe, expect, test } from "vitest";
import {
  householdWizard,
  type HouseholdSetupStep,
} from "@/ui/householdSetup/householdWizard";

const nameMissing = {
  path: "people.partnerA.name",
  reason: { kind: "missing", field: "name" },
} as const;
const spendingBelowZero = {
  path: "spendingWhileWorking",
  reason: { kind: "belowMinimum", minimum: 0 },
} as const;

describe("a field's mark", () => {
  test("shows a missing field only once missing fields are marked", () => {
    const nameRefusalText = (areMissingFieldsMarked: boolean) =>
      householdWizard({ currentStep: "Ages and pay", areMissingFieldsMarked }, [
        nameMissing,
      ]).refusalTextAt("people.partnerA.name");
    expect(nameRefusalText(false)).toBeUndefined();
    expect(nameRefusalText(true)).toBe("Enter a first name or nickname");
  });

  test("shows a refusal other than a missing field before missing fields are marked", () => {
    const wizard = householdWizard(
      { currentStep: "Spending", areMissingFieldsMarked: false },
      [spendingBelowZero],
    );
    expect(wizard.refusalTextAt("spendingWhileWorking")).toBe("At least 0");
  });
});

describe('"Next"', () => {
  test("continues from a step with no refusals, even when another step has one", () => {
    const wizard = householdWizard(
      { currentStep: "Ages and pay", areMissingFieldsMarked: false },
      [spendingBelowZero],
    );
    expect(wizard.next()).toEqual({
      currentStep: "CPP and OAS",
      areMissingFieldsMarked: false,
    });
  });

  test("stays on a step with a missing field and marks it", () => {
    const wizard = householdWizard(
      { currentStep: "Ages and pay", areMissingFieldsMarked: false },
      [nameMissing],
    );
    expect(wizard.next()).toEqual({
      currentStep: "Ages and pay",
      areMissingFieldsMarked: true,
    });
  });

  test("stays on a step whose only refusal isn't a missing field", () => {
    const wizard = householdWizard(
      { currentStep: "Spending", areMissingFieldsMarked: false },
      [spendingBelowZero],
    );
    expect(wizard.next().currentStep).toBe("Spending");
  });

  test("leaves the next step's missing fields unmarked", () => {
    const wizard = householdWizard(
      { currentStep: "Ages and pay", areMissingFieldsMarked: true },
      [],
    );
    expect(wizard.next()).toEqual({
      currentStep: "CPP and OAS",
      areMissingFieldsMarked: false,
    });
  });
});

describe("going straight to a step", () => {
  test("leaves its missing fields unmarked", () => {
    const wizard = householdWizard(
      { currentStep: "Spending", areMissingFieldsMarked: true },
      [],
    );
    expect(wizard.goTo("Ages and pay")).toEqual({
      currentStep: "Ages and pay",
      areMissingFieldsMarked: false,
    });
  });
});

describe('the step "Back" goes to', () => {
  const previousStepFrom = (currentStep: HouseholdSetupStep) =>
    householdWizard({ currentStep, areMissingFieldsMarked: false }, [])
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
      { currentStep: "Review", areMissingFieldsMarked: false },
      [
        { path: "people.partnerA.born", reason: { kind: "under18" } },
        {
          path: "people.partnerB.yearsAbroad",
          reason: { kind: "tooManyYearsAbroad", yearsSince18: 20 },
        },
        {
          path: "people.partnerA.employerShares.purchaseYear",
          reason: { kind: "purchasedAfterBalanceDate" },
        },
        spendingBelowZero,
      ],
    );
    expect(wizard.refusalsIn("Ages and pay")).toEqual([
      { partnerKey: "partnerA", text: "Must be 18 or older" },
    ]);
    expect(wizard.refusalsIn("CPP and OAS")).toEqual([
      { partnerKey: "partnerB", text: "At most 20" },
    ]);
    expect(wizard.refusalsIn("Savings")).toEqual([
      { partnerKey: "partnerA", text: "Can't be in the future" },
    ]);
    expect(wizard.refusalsIn("Spending")).toEqual([
      { partnerKey: null, text: "At least 0" },
    ]);
  });

  test("include a missing field that isn't marked", () => {
    const wizard = householdWizard(
      { currentStep: "Review", areMissingFieldsMarked: false },
      [nameMissing],
    );
    expect(wizard.refusalsIn("Ages and pay")).toEqual([
      { partnerKey: "partnerA", text: "Enter a first name or nickname" },
    ]);
  });

  test("list partner A's before partner B's", () => {
    // The engine gives every missing field before any other refusal, so the two people's refusals arrive mixed.
    const wizard = householdWizard(
      { currentStep: "Review", areMissingFieldsMarked: false },
      [
        nameMissing,
        {
          path: "people.partnerB.pay",
          reason: { kind: "missing", field: "pay" },
        },
        { path: "people.partnerA.born", reason: { kind: "under18" } },
      ],
    );
    expect(
      wizard.refusalsIn("Ages and pay").map(({ partnerKey }) => partnerKey),
    ).toEqual(["partnerA", "partnerA", "partnerB"]);
  });

  test("give a field refused twice only its last refusal", () => {
    // 100.5 years abroad is refused as not a whole number, and as more than the years since turning 18.
    const wizard = householdWizard(
      { currentStep: "Review", areMissingFieldsMarked: false },
      [
        { path: "people.partnerA.yearsAbroad", reason: { kind: "notWhole" } },
        {
          path: "people.partnerA.yearsAbroad",
          reason: { kind: "tooManyYearsAbroad", yearsSince18: 20 },
        },
      ],
    );
    expect(wizard.refusalsIn("CPP and OAS")).toEqual([
      { partnerKey: "partnerA", text: "At most 20" },
    ]);
  });
});
