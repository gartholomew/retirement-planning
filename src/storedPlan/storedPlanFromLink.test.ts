import { describe, expect, test } from "vitest";
import { fcacExampleMortgage } from "@/engine/exampleHousehold.helpers.test";
import { exampleStoredPlan } from "@/storedPlan/exampleStoredPlan";
import {
  examplePassphraseKey as passphraseKey,
  exampleStoredPlanWith,
} from "@/storedPlan/exampleStoredPlan.helpers.test";
import { SCHEMA_VERSION } from "@/storedPlan/migrations";
import { storedPlanFixtures } from "@/storedPlan/storage.helpers.test";
import { openStoredPlanFromLink } from "@/storedPlan/storedPlanFromLink";
import v5Fixture from "@/storedPlan/versions/v5/fixture.json";
import v13Fixture from "@/storedPlan/versions/v13/fixture.json";

const sharedAt = Date.UTC(2026, 11, 1);

describe("the stored plan opened from a link", () => {
  test("holds the link's plan, as last shared when the link was made", () => {
    const { plan } = exampleStoredPlan;
    const storedPlanOpenResult = openStoredPlanFromLink(
      { schemaVersion: SCHEMA_VERSION, sharedAt, plan },
      passphraseKey,
    );
    expect(storedPlanOpenResult).toHaveProperty("storedPlan.plan", plan);
    expect(storedPlanOpenResult).toHaveProperty("storedPlan.lastShare", {
      at: sharedAt,
      plan,
      firstUnsharedChangeAt: null,
    });
  });

  test.each(Object.values(storedPlanFixtures))(
    "has no first unshared change when the link's schema version is $schemaVersion",
    ({ schemaVersion, plan }) => {
      expect(
        openStoredPlanFromLink(
          { schemaVersion, sharedAt, plan },
          passphraseKey,
        ),
      ).toHaveProperty("storedPlan.lastShare.firstUnsharedChangeAt", null);
    },
  );

  test.each(Object.values(storedPlanFixtures))(
    "counts as last changed when the link was made, from schema version $schemaVersion",
    ({ schemaVersion, plan }) => {
      expect(
        openStoredPlanFromLink(
          { schemaVersion, sharedAt, plan },
          passphraseKey,
        ),
      ).toHaveProperty("storedPlan.latestChangeAt", sharedAt);
    },
  );

  test("keeps the passphrase key that opened the link", () => {
    expect(
      openStoredPlanFromLink(
        {
          schemaVersion: SCHEMA_VERSION,
          sharedAt,
          plan: exampleStoredPlan.plan,
        },
        passphraseKey,
      ),
    ).toMatchObject({ storedPlan: { passphraseKey } });
  });

  test("marks every balance as updated in the month of the link's balance date", () => {
    // Before the month the link was made in, so it can't stand in for the balance date.
    const balanceDate = { year: 2026, month: 9 };
    const { plan } = exampleStoredPlanWith({
      plan: {
        householdProfile: { balanceDate, mortgage: fcacExampleMortgage },
      },
    });
    expect(
      openStoredPlanFromLink(
        { schemaVersion: SCHEMA_VERSION, sharedAt, plan },
        passphraseKey,
      ),
    ).toMatchObject({
      storedPlan: {
        balancesLastUpdated: {
          people: { partnerA: balanceDate, partnerB: balanceDate },
          mortgage: balanceDate,
        },
      },
    });
  });

  test("is refused as newer when the link's schema version is newer", () => {
    expect(
      openStoredPlanFromLink(
        { schemaVersion: SCHEMA_VERSION + 1, sharedAt, plan: {} },
        passphraseKey,
      ),
    ).toEqual({ status: "newer" });
  });

  test("is upgraded from an older schema version", () => {
    expect(
      openStoredPlanFromLink(
        { schemaVersion: 5, sharedAt, plan: v5Fixture.plan },
        passphraseKey,
      ),
    ).toHaveProperty("storedPlan.plan", v13Fixture.plan);
  });

  test.each([
    ["has no household profile", {}],
    ["has no saved scenarios", { ...exampleStoredPlan.plan, scenarios: [] }],
  ])("is refused when the link's plan %s", (_case, plan) => {
    expect(
      openStoredPlanFromLink(
        { schemaVersion: SCHEMA_VERSION, sharedAt, plan },
        passphraseKey,
      ),
    ).toEqual({ status: "refused" });
  });
});
