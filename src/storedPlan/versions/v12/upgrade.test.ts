import { describe, expect, test } from "vitest";
import v11Fixture from "@/storedPlan/versions/v11/fixture.json";
import v12Fixture from "@/storedPlan/versions/v12/fixture.json";
import { upgrade } from "@/storedPlan/versions/v12/upgrade";

describe("the upgrade to version 12", () => {
  test("turns version 11's fixture into exactly version 12's", () => {
    expect(upgrade.apply(v11Fixture)).toEqual(v12Fixture);
  });

  test("upgrades a stored plan whose plan was never shared", () => {
    expect(upgrade.apply({ ...v11Fixture, lastShare: null })).toEqual({
      ...v12Fixture,
      lastShare: null,
    });
  });

  test("upgrades a plan link's stored plan, which has no balances last updated yet", () => {
    const { plan, lastShare } = v11Fixture;
    expect(upgrade.apply({ schemaVersion: 11, plan, lastShare })).toEqual({
      schemaVersion: 12,
      plan: v12Fixture.plan,
      lastShare: v12Fixture.lastShare,
    });
  });

  test("keeps an equity payout with the partner who holds the shares", () => {
    const storedPlanWithHolder = (
      { plan, ...otherFields }: typeof v11Fixture | typeof v12Fixture,
      holder: string,
    ) => ({
      ...otherFields,
      plan: {
        ...plan,
        scenarios: plan.scenarios.map((scenario) => ({
          ...scenario,
          oneTimeEvents: {
            ...scenario.oneTimeEvents,
            equityPayout: { year: 2030, amount: 50_000, holder },
          },
        })),
      },
    });
    expect(upgrade.apply(storedPlanWithHolder(v11Fixture, "second"))).toEqual(
      storedPlanWithHolder(v12Fixture, "partnerB"),
    );
  });

  test("leaves a stored plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
