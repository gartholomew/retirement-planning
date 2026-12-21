import { describe, expect, test } from "vitest";
import v4Fixture from "@/storedPlan/versions/v4/fixture.json";
import v5Fixture from "@/storedPlan/versions/v5/fixture.json";
import { upgrade } from "@/storedPlan/versions/v5/upgrade";

describe("the upgrade to version 5", () => {
  test("turns version 4's fixture into exactly version 5's", () => {
    expect(upgrade.apply(v4Fixture)).toEqual(v5Fixture);
  });

  test("gives each prepayment and one-time cost its index in its list as its id, in the plan and its last share", () => {
    const [scenario] = v4Fixture.plan.scenarios;
    const plan = {
      ...v4Fixture.plan,
      scenarios: [
        {
          ...scenario,
          mortgagePrepayments: [
            { year: 2027, amount: 10_000 },
            { year: 2028, amount: 10_000 },
          ],
          oneTimeCosts: [
            { year: 2031, label: "New roof", amount: 25_000 },
            { year: 2033, label: "Car", amount: 30_000 },
          ],
        },
      ],
    };
    const withIds = {
      scenarios: [
        {
          mortgagePrepayments: [
            { id: "0", year: 2027 },
            { id: "1", year: 2028 },
          ],
          oneTimeCosts: [
            { id: "0", year: 2031 },
            { id: "1", year: 2033 },
          ],
        },
      ],
    };
    expect(
      upgrade.apply({
        ...v4Fixture,
        plan,
        lastShare: { ...v4Fixture.lastShare, plan },
      }),
    ).toMatchObject({ plan: withIds, lastShare: { plan: withIds } });
  });

  test("leaves a plan it can't read for the current schema to refuse", () => {
    expect(upgrade.apply(null)).toBeNull();
  });
});
