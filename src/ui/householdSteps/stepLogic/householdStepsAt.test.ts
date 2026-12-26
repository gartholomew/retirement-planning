import { describe, expect, test } from "vitest";
import { householdStepsAt } from "@/ui/householdSteps/stepLogic/householdStepsAt";
import type { HouseholdSetupTopic } from "@/ui/householdSteps/stepLogic/topics";

const topics: HouseholdSetupTopic[] = [
  "Ages and pay",
  "CPP and OAS",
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
      householdStepsAt({ currentStep: 0, missingFieldsMarked }, topics, [
        nameMissing,
      ]).refusalAt("people.first.name");
    expect(refusalAtName(false)).toBeUndefined();
    expect(refusalAtName(true)).toBe("Enter a first name or nickname");
  });

  test("shows a refusal other than a missing field before missing fields are marked", () => {
    const steps = householdStepsAt(
      { currentStep: 2, missingFieldsMarked: false },
      topics,
      [spendingBelowZero],
    );
    expect(steps.refusalAt("spendingWhileWorking")).toBe("At least 0");
  });
});

describe('"Next"', () => {
  test("continues from a step with no refusals, even when another step has one", () => {
    const steps = householdStepsAt(
      { currentStep: 0, missingFieldsMarked: false },
      topics,
      [spendingBelowZero],
    );
    expect(steps.next()).toEqual({
      currentStep: 1,
      missingFieldsMarked: false,
    });
  });

  test("stays on a step with a missing field and marks it", () => {
    const steps = householdStepsAt(
      { currentStep: 0, missingFieldsMarked: false },
      topics,
      [nameMissing],
    );
    expect(steps.next()).toEqual({ currentStep: 0, missingFieldsMarked: true });
  });

  test("stays on a step whose only refusal isn't a missing field", () => {
    const steps = householdStepsAt(
      { currentStep: 2, missingFieldsMarked: false },
      topics,
      [spendingBelowZero],
    );
    expect(steps.next().currentStep).toBe(2);
  });

  test("leaves the next step's missing fields unmarked", () => {
    const steps = householdStepsAt(
      { currentStep: 0, missingFieldsMarked: true },
      topics,
      [],
    );
    expect(steps.next()).toEqual({
      currentStep: 1,
      missingFieldsMarked: false,
    });
  });
});

describe("going straight to a step", () => {
  test("leaves its missing fields unmarked", () => {
    const steps = householdStepsAt(
      { currentStep: 2, missingFieldsMarked: true },
      topics,
      [],
    );
    expect(steps.goTo(0)).toEqual({
      currentStep: 0,
      missingFieldsMarked: false,
    });
  });
});

describe("a step's refusals", () => {
  test("are those of the fields it asks for", () => {
    const steps = householdStepsAt(
      { currentStep: 3, missingFieldsMarked: false },
      topics,
      [
        { path: "people.first.born", reason: { kind: "under18" } },
        {
          path: "people.second.yearsAbroad",
          reason: { kind: "tooManyYearsAbroad", yearsSince18: 20 },
        },
        spendingBelowZero,
      ],
    );
    expect(steps.refusalsIn("Ages and pay")).toEqual([
      { partner: "first", text: "Must be 18 or older" },
    ]);
    expect(steps.refusalsIn("CPP and OAS")).toEqual([
      { partner: "second", text: "At most 20" },
    ]);
    expect(steps.refusalsIn("Spending")).toEqual([
      { partner: null, text: "At least 0" },
    ]);
  });

  test("include a missing field that isn't marked", () => {
    const steps = householdStepsAt(
      { currentStep: 3, missingFieldsMarked: false },
      topics,
      [nameMissing],
    );
    expect(steps.refusalsIn("Ages and pay")).toEqual([
      { partner: "first", text: "Enter a first name or nickname" },
    ]);
  });

  test("list the first person's before the second person's", () => {
    // The engine gives every missing field before any other refusal, so the two people's refusals arrive mixed.
    const steps = householdStepsAt(
      { currentStep: 3, missingFieldsMarked: false },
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
      steps.refusalsIn("Ages and pay").map(({ partner }) => partner),
    ).toEqual(["first", "first", "second"]);
  });

  test("give a field refused twice only its last refusal", () => {
    // 100.5 years abroad is refused as not a whole number, and as more than the years since turning 18.
    const steps = householdStepsAt(
      { currentStep: 3, missingFieldsMarked: false },
      topics,
      [
        { path: "people.first.yearsAbroad", reason: { kind: "notWhole" } },
        {
          path: "people.first.yearsAbroad",
          reason: { kind: "tooManyYearsAbroad", yearsSince18: 20 },
        },
      ],
    );
    expect(steps.refusalsIn("CPP and OAS")).toEqual([
      { partner: "first", text: "At most 20" },
    ]);
  });
});
