import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { exampleStoredPlanWith } from "@/storedPlan/exampleStoredPlan.helpers.test";
import { sharingStatusOf } from "@/storedPlan/sharingStatus";

const { plan: sharedPlan } = exampleStoredPlanWith({
  plan: { householdProfile: { spendingWhileWorking: 64_000 } },
});
const { plan: changedPlan } = exampleStoredPlanWith({
  plan: { householdProfile: { spendingWhileWorking: 65_000 } },
});

describe("the share reminder", () => {
  test("is due before the plan is first shared", () => {
    expect(
      sharingStatusOf(
        exampleStoredPlanWith({ lastShare: null }),
        Date.parse("2026-12-01T12:00"),
      ),
    ).toHaveProperty("isShareReminderDue", true);
  });

  // The share reminder is due once a change has been unshared for more than 7 days.
  test.each([
    ["isn't due on the 7th day", "2026-12-08T12:00", false],
    ["is due on the 8th day", "2026-12-09T12:00", true],
  ])("%s after the first unshared change", (_case, now, isShareReminderDue) => {
    const storedPlan = exampleStoredPlanWith({
      plan: changedPlan,
      lastShare: {
        at: Date.parse("2026-11-20T12:00"),
        plan: sharedPlan,
        firstUnsharedChangeAt: Date.parse("2026-12-01T12:00"),
      },
    });
    expect(sharingStatusOf(storedPlan, Date.parse(now))).toHaveProperty(
      "isShareReminderDue",
      isShareReminderDue,
    );
  });
});

describe("the days since the last share", () => {
  beforeEach(() => {
    vi.stubEnv("TZ", "America/Toronto");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // Toronto's clocks went forward on 8 March 2026, a day of 23 hours, and back on 1 November 2026, a day of 25.
  test.each([
    [
      "by calendar date, not by 24 hours",
      "2026-12-01T23:00",
      "2026-12-02T01:00",
      1,
    ],
    [
      "across the day the clocks go forward",
      "2026-03-07T12:00",
      "2026-03-09T12:00",
      2,
    ],
    [
      "across the day the clocks go back",
      "2026-10-31T12:00",
      "2026-11-02T12:00",
      2,
    ],
    [
      "as none when the share is later than today",
      "2026-12-03T12:00",
      "2026-12-01T12:00",
      0,
    ],
  ])("are counted %s", (_case, sharedAt, now, daysAgo) => {
    const at = Date.parse(sharedAt);
    const storedPlan = exampleStoredPlanWith({
      lastShare: { at, plan: sharedPlan, firstUnsharedChangeAt: null },
    });
    expect(sharingStatusOf(storedPlan, Date.parse(now))).toHaveProperty(
      "lastShared",
      { at, daysAgo },
    );
  });
});

describe("unshared changes", () => {
  test("count from the last share when the first one has no time", () => {
    const sharedAt = Date.parse("2026-12-01T12:00");
    const storedPlan = exampleStoredPlanWith({
      plan: changedPlan,
      lastShare: {
        at: sharedAt,
        plan: sharedPlan,
        firstUnsharedChangeAt: null,
      },
    });
    expect(
      sharingStatusOf(storedPlan, Date.parse("2026-12-04T12:00")),
    ).toHaveProperty("unsharedChanges", {
      changes: [{ kind: "household" }],
      firstChange: { at: sharedAt, daysAgo: 3 },
    });
  });
});

describe("a plan that's the same as last shared", () => {
  test("has nothing to share, though the last share has a time for a first unshared change", () => {
    const storedPlan = exampleStoredPlanWith({
      plan: sharedPlan,
      lastShare: {
        at: Date.parse("2026-12-01T12:00"),
        plan: sharedPlan,
        firstUnsharedChangeAt: Date.parse("2026-12-02T12:00"),
      },
    });
    // More than 7 days after that time, so the share reminder would be due if the time decided it.
    expect(
      sharingStatusOf(storedPlan, Date.parse("2026-12-20T12:00")),
    ).toMatchObject({ unsharedChanges: null, isShareReminderDue: false });
  });
});
