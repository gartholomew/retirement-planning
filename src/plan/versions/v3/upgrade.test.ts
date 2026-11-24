import { expect, test } from "vitest";
import v2Fixture from "@/plan/versions/v2/fixture.json";
import v3Fixture from "@/plan/versions/v3/fixture.json";
import { upgrade } from "@/plan/versions/v3/upgrade";

test("version 2's fixture upgrades to exactly version 3's", () => {
  expect(upgrade.apply(v2Fixture)).toEqual(v3Fixture);
});

test("lowers a working person's part-time pay above their career pay to it, rounded down to $1,000", () => {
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
        first: { partTimePay: 72_000 },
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

test("a plan it can't read is left for the current schema to refuse", () => {
  expect(upgrade.apply(null)).toBeNull();
});
