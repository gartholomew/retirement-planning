import { afterEach, describe, expect, test, vi } from "vitest";
import { exampleScenario } from "@/engine";
import { withFacts } from "@/engine/exampleHousehold.helpers.test";
import {
  exampleStoredPlanWith,
  savedScenarioWith,
} from "@/storedPlan/exampleStoredPlan.helpers.test";
import { changeStoredPlan, memoryStorage } from "@/storedPlan/storage";
import type { StoredPlanAction } from "@/storedPlan/storedPlanAction";
import type { StoredPlan } from "@/storedPlan/storedPlanSchema";

const first = savedScenarioWith({ id: "a", name: "Retire at 65" });
const second = savedScenarioWith({ id: "b", name: "Scenario 2" });
const third = savedScenarioWith({ id: "c", name: "Part-time" });
const storedPlan = exampleStoredPlanWith({
  plan: { scenarios: [first, second, third] },
});

const november = { year: 2026, month: 11 };

// These tests check the stored plan a change returns. storage.test.ts checks that it's saved.
const storage = memoryStorage();

describe("an edited scenario", () => {
  test("is saved in its place, leaving the rest of the stored plan alone", () => {
    const edited = withFacts(second, {
      levers: { retirementSpending: 72_000 },
    });
    expect(
      changeStoredPlan(storage, storedPlan, {
        type: "scenarioEdited",
        scenario: edited,
      }),
    ).toEqual(
      exampleStoredPlanWith({ plan: { scenarios: [first, edited, third] } }),
    );
  });
});

describe("a new scenario", () => {
  const adding: StoredPlanAction = {
    type: "scenarioAdded",
    id: "d",
    scenario: exampleScenario,
  };

  test('goes last, named "Scenario N" when it\'s the Nth', () => {
    expect(
      changeStoredPlan(storage, storedPlan, adding).plan.scenarios.at(-1),
    ).toEqual({
      ...exampleScenario,
      id: "d",
      name: "Scenario 4",
    });
  });

  test("counts up past a taken name to the first free one", () => {
    const taken = exampleStoredPlanWith({
      plan: {
        scenarios: [
          first,
          second,
          savedScenarioWith({ id: "c", name: "Scenario 4" }),
        ],
      },
    });
    expect(names(changeStoredPlan(storage, taken, adding))).toEqual([
      "Retire at 65",
      "Scenario 2",
      "Scenario 4",
      "Scenario 5",
    ]);
  });
});

describe("a rename", () => {
  const namesAfterRenaming = (name: string) =>
    names(
      changeStoredPlan(storage, storedPlan, {
        type: "scenarioRenamed",
        id: "b",
        name,
      }),
    );

  test("is trimmed", () => {
    expect(namesAfterRenaming("  Retire early ")).toEqual([
      "Retire at 65",
      "Retire early",
      "Part-time",
    ]);
  });

  test("to a blank name keeps the old one", () => {
    expect(namesAfterRenaming("   ")).toEqual(names(storedPlan));
  });
});

describe("a duplicate", () => {
  test("goes right after its original as its copy", () => {
    const duplicated = changeStoredPlan(storage, storedPlan, {
      type: "scenarioDuplicated",
      id: "b",
      copyId: "d",
    });
    const copy = { ...second, id: "d", name: "Scenario 2 (copy)" };
    expect(duplicated).toEqual(
      exampleStoredPlanWith({
        plan: { scenarios: [first, second, copy, third] },
      }),
    );
  });
});

describe("deleting a scenario", () => {
  test("removes it from the plan", () => {
    expect(
      changeStoredPlan(storage, storedPlan, {
        type: "scenarioDeleted",
        id: "b",
      }),
    ).toEqual(exampleStoredPlanWith({ plan: { scenarios: [first, third] } }));
  });

  test("leaves the only scenario in place", () => {
    const onlyOne = exampleStoredPlanWith({ plan: { scenarios: [first] } });
    expect(
      changeStoredPlan(storage, onlyOne, { type: "scenarioDeleted", id: "a" }),
    ).toBe(onlyOne);
  });
});

describe("setting the plan passphrase", () => {
  test("keeps the key derived from it, leaving the rest of the stored plan alone", () => {
    // "key" and "salt" in base64url.
    const passphraseKey = { key: "a2V5", salt: "c2FsdA" };
    expect(
      changeStoredPlan(storage, storedPlan, {
        type: "passphraseSet",
        passphraseKey,
      }),
    ).toEqual(
      exampleStoredPlanWith({
        plan: { scenarios: [first, second, third] },
        passphraseKey,
      }),
    );
  });
});

describe("sharing the plan", () => {
  test("keeps the plan that was shared, though the stored plan's changed before the share was saved", () => {
    const changedStoredPlan = exampleStoredPlanWith({
      plan: { scenarios: [first, third] },
    });
    const lastShare = {
      at: Date.UTC(2026, 11, 1),
      plan: storedPlan.plan,
    };
    expect(
      changeStoredPlan(storage, changedStoredPlan, {
        type: "planShared",
        lastShare,
      }),
    ).toEqual(
      exampleStoredPlanWith({
        plan: { scenarios: [first, third] },
        lastShare,
      }),
    );
  });
});

describe("an action the stored plan would refuse", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The scenario limits cap retirement spending at $150,000. The plan's first scenario already has id "a". A name
  // needs a letter, and a balance can't be below zero.
  test.each<[string, StoredPlanAction, (string | number)[]]>([
    [
      "an edited household's name",
      {
        type: "householdEdited",
        householdProfile: withFacts(storedPlan.plan.householdProfile, {
          people: { first: { name: " " } },
        }),
        clockMonth: november,
      },
      ["plan", "householdProfile", "people", "first", "name"],
    ],
    [
      "an updated balance",
      {
        type: "balancesUpdated",
        householdProfile: withFacts(storedPlan.plan.householdProfile, {
          people: { first: { tfsa: { balance: -1 } } },
        }),
        clockMonth: november,
      },
      ["plan", "householdProfile", "people", "first", "tfsa", "balance"],
    ],
    [
      "an edited scenario's spending",
      {
        type: "scenarioEdited",
        scenario: withFacts(second, {
          levers: { retirementSpending: 150_001 },
        }),
      },
      ["plan", "scenarios", 1, "levers", "retirementSpending"],
    ],
    [
      "a new scenario's spending",
      {
        type: "scenarioAdded",
        id: "d",
        scenario: withFacts(exampleScenario, {
          levers: { retirementSpending: 150_001 },
        }),
      },
      ["plan", "scenarios", 3, "levers", "retirementSpending"],
    ],
    [
      "a new scenario's id",
      { type: "scenarioAdded", id: "a", scenario: exampleScenario },
      ["plan", "scenarios", 3, "id"],
    ],
    [
      "a copy's id",
      { type: "scenarioDuplicated", id: "b", copyId: "a" },
      ["plan", "scenarios", 2, "id"],
    ],
  ])(
    "leaves the stored plan as it was, and logs the refusal of %s",
    (_, action, refusedPath) => {
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => undefined);
      expect(changeStoredPlan(storage, storedPlan, action)).toBe(storedPlan);
      expect(consoleError).toHaveBeenCalledExactlyOnceWith(
        `applyStoredPlanAction ignored a ${action.type} the stored plan refuses:`,
        [expect.objectContaining({ path: refusedPath })],
      );
    },
  );
});

const names = ({ plan }: StoredPlan) => plan.scenarios.map(({ name }) => name);
