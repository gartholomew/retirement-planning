import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { exampleScenario } from "@/engine";
import { withFacts } from "@/engine/exampleHousehold.helpers.test";
import {
  examplePassphraseKey,
  exampleStoredPlanWith,
  savedScenarioWith,
} from "@/storedPlan/exampleStoredPlan.helpers.test";
import type { StoredPlanAction } from "@/storedPlan/storedPlanAction";
import { inMemoryStoreOf } from "@/storedPlan/storedPlanStore";

const first = savedScenarioWith({ id: "a", name: "Retire at 65" });
const second = savedScenarioWith({ id: "b", name: "Scenario 2" });
const third = savedScenarioWith({ id: "c", name: "Part-time" });
const storedPlan = exampleStoredPlanWith({
  plan: { scenarios: [first, second, third] },
});

const november = { year: 2026, month: 11 };

describe("a scenario action", () => {
  const now = Date.UTC(2026, 10, 5);

  beforeEach(() => {
    vi.useFakeTimers({ now });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("an edited scenario", () => {
    test("is saved in its place, leaving everything but the latest change alone", () => {
      const edited = withFacts(second, {
        levers: { retirementSpending: 72_000 },
      });
      const store = inMemoryStoreOf(storedPlan);
      store.changeStoredPlan({ type: "scenarioEdited", scenario: edited });
      expect(store.storedPlanState).toHaveProperty(
        "storedPlan",
        exampleStoredPlanWith({
          plan: { scenarios: [first, edited, third] },
          latestChangeAt: now,
        }),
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
      const store = inMemoryStoreOf(storedPlan);
      store.changeStoredPlan(adding);
      expect(store.storedPlanState).toHaveProperty(
        "storedPlan.plan.scenarios",
        [
          first,
          second,
          third,
          { ...exampleScenario, id: "d", name: "Scenario 4" },
        ],
      );
    });

    test("counts up past a taken name to the first free one", () => {
      const store = inMemoryStoreOf(
        exampleStoredPlanWith({
          plan: {
            scenarios: [
              first,
              second,
              savedScenarioWith({ id: "c", name: "Scenario 4" }),
            ],
          },
        }),
      );
      store.changeStoredPlan(adding);
      expect(store.storedPlanState).toHaveProperty(
        "storedPlan.plan.scenarios.3.name",
        "Scenario 5",
      );
    });
  });

  describe("a rename", () => {
    test("is trimmed", () => {
      const store = inMemoryStoreOf(storedPlan);
      store.changeStoredPlan({
        type: "scenarioRenamed",
        id: "b",
        name: "  Retire early ",
      });
      expect(store.storedPlanState).toHaveProperty(
        "storedPlan.plan.scenarios",
        [first, { ...second, name: "Retire early" }, third],
      );
    });

    test("to a blank name keeps the old one", () => {
      const store = inMemoryStoreOf(storedPlan);
      store.changeStoredPlan({ type: "scenarioRenamed", id: "b", name: "   " });
      expect(store.storedPlanState).toHaveProperty("storedPlan", storedPlan);
    });
  });

  describe("a duplicate", () => {
    test("goes right after its original as its copy", () => {
      const store = inMemoryStoreOf(storedPlan);
      store.changeStoredPlan({
        type: "scenarioDuplicated",
        id: "b",
        copyId: "d",
      });
      const copy = { ...second, id: "d", name: "Scenario 2 (copy)" };
      expect(store.storedPlanState).toHaveProperty(
        "storedPlan",
        exampleStoredPlanWith({
          plan: { scenarios: [first, second, copy, third] },
          latestChangeAt: now,
        }),
      );
    });
  });

  describe("deleting a scenario", () => {
    test("removes it from the plan", () => {
      const store = inMemoryStoreOf(storedPlan);
      store.changeStoredPlan({ type: "scenarioDeleted", id: "b" });
      expect(store.storedPlanState).toHaveProperty(
        "storedPlan",
        exampleStoredPlanWith({
          plan: { scenarios: [first, third] },
          latestChangeAt: now,
        }),
      );
    });

    test("leaves the only scenario in place", () => {
      const onlyOne = exampleStoredPlanWith({ plan: { scenarios: [first] } });
      const store = inMemoryStoreOf(onlyOne);
      store.changeStoredPlan({ type: "scenarioDeleted", id: "a" });
      expect(store.storedPlanState).toHaveProperty("storedPlan", onlyOne);
    });
  });
});

describe("setting the plan passphrase", () => {
  test("keeps the key derived from it, leaving the rest of the stored plan alone", () => {
    const store = inMemoryStoreOf(storedPlan);
    store.changeStoredPlan({
      type: "passphraseSet",
      passphraseKey: examplePassphraseKey,
    });
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan",
      exampleStoredPlanWith({
        plan: { scenarios: [first, second, third] },
        passphraseKey: examplePassphraseKey,
      }),
    );
  });

  test("keeps the first key when another tab sets a passphrase too, since links may already be locked with it", () => {
    const firstKey = { ...examplePassphraseKey, key: "A".repeat(43) };
    const secondKey = { ...examplePassphraseKey, key: "B".repeat(43) };
    const store = inMemoryStoreOf(storedPlan);
    store.changeStoredPlan({ type: "passphraseSet", passphraseKey: firstKey });
    store.changeStoredPlan({ type: "passphraseSet", passphraseKey: secondKey });
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.passphraseKey",
      firstKey,
    );
  });
});

describe("a share", () => {
  test("records its link's plan and time, though the plan has changed since", () => {
    const share = { at: Date.UTC(2026, 10, 1), plan: storedPlan.plan };
    const store = inMemoryStoreOf(storedPlan);
    store.changeStoredPlan({ type: "scenarioDeleted", id: "b" });
    store.changeStoredPlan({ type: "planShared", share });
    expect(store.storedPlanState).toMatchObject({
      storedPlan: { lastShare: share },
    });
  });
});

describe("the first unshared change", () => {
  const changedAt = Date.UTC(2026, 10, 3);

  beforeEach(() => {
    vi.useFakeTimers({ now: changedAt });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const { plan: sharedPlan } = exampleStoredPlanWith({
    plan: { scenarios: [first, second] },
  });
  const sharedStoredPlan = exampleStoredPlanWith({
    plan: sharedPlan,
    lastShare: {
      at: Date.UTC(2026, 10, 1),
      plan: sharedPlan,
      firstUnsharedChangeAt: null,
    },
  });
  // The second scenario was renamed at `changedAt`.
  const changedStoredPlan = withFacts(sharedStoredPlan, {
    plan: { scenarios: [first, { ...second, name: "Travel more" }] },
    lastShare: { firstUnsharedChangeAt: changedAt },
  });
  const renaming = (name: string): StoredPlanAction => ({
    type: "scenarioRenamed",
    id: "b",
    name,
  });

  test("is timed when it's made", () => {
    const store = inMemoryStoreOf(sharedStoredPlan);
    store.changeStoredPlan(renaming("Travel more"));
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.lastShare.firstUnsharedChangeAt",
      changedAt,
    );
  });

  test("keeps its time through a later change", () => {
    const store = inMemoryStoreOf(changedStoredPlan);
    vi.setSystemTime(Date.UTC(2026, 10, 5));
    store.changeStoredPlan({ type: "scenarioDeleted", id: "a" });
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.lastShare.firstUnsharedChangeAt",
      changedAt,
    );
  });

  test("is cleared once the plan is back as last shared", () => {
    const store = inMemoryStoreOf(changedStoredPlan);
    vi.setSystemTime(Date.UTC(2026, 10, 5));
    store.changeStoredPlan(renaming(second.name));
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.lastShare.firstUnsharedChangeAt",
      null,
    );
  });

  test("is timed when the plan link has been sent, if it was made while the link was being sent", () => {
    const store = inMemoryStoreOf(changedStoredPlan);
    const linkSentAt = Date.UTC(2026, 10, 9);
    vi.setSystemTime(linkSentAt);
    store.changeStoredPlan({
      type: "planShared",
      share: { at: Date.UTC(2026, 10, 8), plan: sharedPlan },
    });
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.lastShare.firstUnsharedChangeAt",
      linkSentAt,
    );
  });

  // The clock was ahead for the share, for the first change or for both.
  test("is timed by the clock once it's set back, though the last share and an earlier change have later times", () => {
    const store = inMemoryStoreOf(changedStoredPlan);
    const beforeLastShare = Date.UTC(2026, 9, 20);
    vi.setSystemTime(beforeLastShare);
    store.changeStoredPlan(renaming("Travel most"));
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.lastShare.firstUnsharedChangeAt",
      beforeLastShare,
    );
  });
});

describe("the latest change", () => {
  const latestChangeAt = Date.UTC(2026, 10, 3);
  const now = Date.UTC(2026, 10, 5);
  const changedBefore = exampleStoredPlanWith({
    plan: { scenarios: [first, second] },
    latestChangeAt,
  });

  beforeEach(() => {
    vi.useFakeTimers({ now });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("is timed when it's made, though an earlier change has a time", () => {
    const store = inMemoryStoreOf(changedBefore);
    store.changeStoredPlan({ type: "scenarioDeleted", id: "b" });
    expect(store.storedPlanState).toHaveProperty(
      "storedPlan.latestChangeAt",
      now,
    );
  });

  test.each<[string, StoredPlanAction]>([
    [
      "setting the plan passphrase",
      { type: "passphraseSet", passphraseKey: examplePassphraseKey },
    ],
    [
      "a share",
      { type: "planShared", share: { at: now, plan: changedBefore.plan } },
    ],
    [
      "a rename to the same name",
      { type: "scenarioRenamed", id: "b", name: second.name },
    ],
  ])(
    "keeps its time through %s, which leaves the plan as it was",
    (_, action) => {
      const store = inMemoryStoreOf(changedBefore);
      store.changeStoredPlan(action);
      expect(store.storedPlanState).toHaveProperty(
        "storedPlan.latestChangeAt",
        latestChangeAt,
      );
    },
  );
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
          people: { partnerA: { name: " " } },
        }),
        clockMonth: november,
      },
      ["plan", "householdProfile", "people", "partnerA", "name"],
    ],
    [
      "an updated balance",
      {
        type: "balancesUpdated",
        householdProfile: withFacts(storedPlan.plan.householdProfile, {
          people: { partnerA: { tfsa: { balance: -1 } } },
        }),
        clockMonth: november,
      },
      ["plan", "householdProfile", "people", "partnerA", "tfsa", "balance"],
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
      const store = inMemoryStoreOf(storedPlan);
      const storedPlanStateBefore = store.storedPlanState;
      store.changeStoredPlan(action);
      expect(store.storedPlanState).toBe(storedPlanStateBefore);
      expect(consoleError).toHaveBeenCalledExactlyOnceWith(
        `applyStoredPlanAction ignored a ${action.type} the stored plan refuses:`,
        [expect.objectContaining({ path: refusedPath })],
      );
    },
  );
});
