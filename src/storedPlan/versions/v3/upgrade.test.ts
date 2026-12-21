import { describe, expect, test } from "vitest";
import v2Fixture from "@/storedPlan/versions/v2/fixture.json";
import v3Fixture from "@/storedPlan/versions/v3/fixture.json";
import { upgrade } from "@/storedPlan/versions/v3/upgrade";

describe("the upgrade to version 3", () => {
  test("turns version 2's fixture into exactly version 3's", () => {
    expect(upgrade.apply(v2Fixture)).toEqual(v3Fixture);
  });

  test("lowers a working person's part-time pay above their career pay to it", () => {
    const { plan } = v2Fixture;
    const { first, second } = plan.householdProfile.people;
    const overpaid = {
      householdProfile: {
        ...plan.householdProfile,
        people: {
          first: { ...first, retired: false, pay: 72_500 },
          second: { ...second, retired: true },
        },
      },
      scenarios: plan.scenarios.map((scenario) => ({
        ...scenario,
        people: {
          first: { ...scenario.people.first, partTimePay: 80_000 },
          second: { ...scenario.people.second, partTimePay: 50_000 },
        },
      })),
    };
    // The second is retired, and paid their household profile's part-time pay instead, so theirs stays.
    const lowered = {
      scenarios: plan.scenarios.map(() => ({
        people: {
          first: { partTimePay: 72_500 },
          second: { partTimePay: 50_000 },
        },
      })),
    };
    expect(
      upgrade.apply({
        ...v2Fixture,
        plan: overpaid,
        lastShare: { at: 0, plan: overpaid },
      }),
    ).toMatchObject({ plan: lowered, lastShare: { plan: lowered } });
  });

  test("leaves a plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
