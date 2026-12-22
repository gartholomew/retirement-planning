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
const changedAt = Date.UTC(2026, 10, 3);

// These tests check the stored plan a change returns. storage.test.ts checks that it's saved.
const storage = memoryStorage();

describe("an edited scenario", () => {
  test("is saved in its place, leaving the rest of the stored plan alone", () => {
    const edited = withFacts(second, {
      levers: { retirementSpending: 72_000 },
    });
    expect(
      changeStoredPlan(
        storage,
        storedPlan,
        {
          type: "scenarioEdited",
          scenario: edited,
        },
        changedAt,
      ),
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
      changeStoredPlan(
        storage,
        storedPlan,
        adding,
        changedAt,
      ).plan.scenarios.at(-1),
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
    expect(names(changeStoredPlan(storage, taken, adding, changedAt))).toEqual([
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
      changeStoredPlan(
        storage,
        storedPlan,
        {
          type: "scenarioRenamed",
          id: "b",
          name,
        },
        changedAt,
      ),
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
    const duplicated = changeStoredPlan(
      storage,
      storedPlan,
      {
        type: "scenarioDuplicated",
        id: "b",
        copyId: "d",
      },
      changedAt,
    );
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
      changeStoredPlan(
        storage,
        storedPlan,
        {
          type: "scenarioDeleted",
          id: "b",
        },
        changedAt,
      ),
    ).toEqual(exampleStoredPlanWith({ plan: { scenarios: [first, third] } }));
  });

  test("leaves the only scenario in place", () => {
    const onlyOne = exampleStoredPlanWith({ plan: { scenarios: [first] } });
    expect(
      changeStoredPlan(
        storage,
        onlyOne,
        { type: "scenarioDeleted", id: "a" },
        changedAt,
      ),
    ).toEqual(onlyOne);
  });
});

describe("setting the plan passphrase", () => {
  test("keeps the key derived from it, leaving the rest of the stored plan alone", () => {
    // "key" and "salt" in base64url.
    const passphraseKey = { key: "a2V5", salt: "c2FsdA" };
    expect(
      changeStoredPlan(
        storage,
        storedPlan,
        {
          type: "passphraseSet",
          passphraseKey,
        },
        changedAt,
      ),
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
    const sharedAt = Date.UTC(2026, 11, 1);
    const lastShare = { at: sharedAt, plan: storedPlan.plan };
    expect(
      changeStoredPlan(
        storage,
        changedStoredPlan,
        { type: "planShared", lastShare },
        sharedAt,
      ),
    ).toEqual(
      exampleStoredPlanWith({
        plan: { scenarios: [first, third] },
        lastShare,
        firstUnsharedChangeAt: sharedAt,
      }),
    );
  });
});

describe("the first unshared change", () => {
  const sharedStoredPlan = exampleStoredPlanWith({
    plan: { scenarios: [first, second] },
    lastShare: {
      at: Date.UTC(2026, 10, 1),
      plan: { ...storedPlan.plan, scenarios: [first, second] },
    },
    firstUnsharedChangeAt: null,
  });
  const renaming = (name: string): StoredPlanAction => ({
    type: "scenarioRenamed",
    id: "b",
    name,
  });
  const changedStoredPlan = changeStoredPlan(
    storage,
    sharedStoredPlan,
    renaming("Travel more"),
    changedAt,
  );

  test("is timed when it's made", () => {
    expect(changedStoredPlan.firstUnsharedChangeAt).toBe(changedAt);
  });

  test("keeps its time through a later change", () => {
    const changedAgain = changeStoredPlan(
      storage,
      changedStoredPlan,
      { type: "scenarioDeleted", id: "a" },
      Date.UTC(2026, 10, 5),
    );
    expect(changedAgain.firstUnsharedChangeAt).toBe(changedAt);
  });

  test("is cleared once the plan is back as last shared", () => {
    const changedBack = changeStoredPlan(
      storage,
      changedStoredPlan,
      renaming(second.name),
      Date.UTC(2026, 10, 5),
    );
    expect(changedBack.firstUnsharedChangeAt).toBeNull();
  });

  test("is timed at a new share, when it was made while the plan link was being sent", () => {
    const newShareAt = Date.UTC(2026, 10, 9);
    const sharedAgain = changeStoredPlan(
      storage,
      changedStoredPlan,
      {
        type: "planShared",
        lastShare: { at: newShareAt, plan: sharedStoredPlan.plan },
      },
      newShareAt,
    );
    expect(sharedAgain.firstUnsharedChangeAt).toBe(newShareAt);
  });

  // The clock was ahead for the share, for the first change or for both.
  test("is timed by the clock once it's set back, though the last share and an earlier change have later times", () => {
    const beforeLastShare = Date.UTC(2026, 9, 20);
    const changedAgain = changeStoredPlan(
      storage,
      changedStoredPlan,
      renaming("Travel most"),
      beforeLastShare,
    );
    expect(changedAgain.firstUnsharedChangeAt).toBe(beforeLastShare);
  });

  test("isn't recorded before the plan is first shared", () => {
    const neverShared = exampleStoredPlanWith({
      plan: { scenarios: [first, second] },
      lastShare: null,
      firstUnsharedChangeAt: null,
    });
    expect(
      changeStoredPlan(storage, neverShared, renaming("Travel more"), changedAt)
        .firstUnsharedChangeAt,
    ).toBeNull();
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
      expect(changeStoredPlan(storage, storedPlan, action, changedAt)).toBe(
        storedPlan,
      );
      expect(consoleError).toHaveBeenCalledExactlyOnceWith(
        `applyStoredPlanAction ignored a ${action.type} the stored plan refuses:`,
        [expect.objectContaining({ path: refusedPath })],
      );
    },
  );
});

const names = ({ plan }: StoredPlan) => plan.scenarios.map(({ name }) => name);
