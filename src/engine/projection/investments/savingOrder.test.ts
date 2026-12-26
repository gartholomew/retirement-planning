import { describe, expect, test } from "vitest";
import {
  bothRetiringIn,
  bothWorking,
  exampleProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("the saving order", () => {
  // July to December's pay is $20,000 and $30,000, and spending $10,000: a surplus of $40,000.
  const surplusOf40000 = {
    balanceDate: { year: 2026, month: 6 },
    spendingWhileWorking: 20_000,
    people: { first: { pay: 40_000 }, second: { pay: 60_000 } },
  };

  test("fills the RRSP room of the person with the higher earned income first", () => {
    const profile = exampleProfileWith(bothWorking, surplusOf40000, {
      people: {
        first: { rrsp: { roomLeft: 50_000 } },
        second: { rrsp: { roomLeft: 30_000 } },
      },
    });
    const [y2026] = runScenario(
      profile,
      newScenarioWith(profile, bothRetiringIn(2050)),
    ).years;
    expect(y2026?.people.first).toMatchObject({
      rrsp: { contributions: 10_000 },
      nonRegistered: { contributions: 0 },
    });
    expect(y2026?.people.second).toMatchObject({
      rrsp: { contributions: 30_000 },
      nonRegistered: { contributions: 0 },
    });
  });

  test("puts the rest of the surplus in non-registered once all RRSP room is full, split by each person's pay", () => {
    const profile = exampleProfileWith(bothWorking, surplusOf40000, {
      people: {
        first: { rrsp: { roomLeft: 5_000 } },
        second: { rrsp: { roomLeft: 5_000 } },
      },
    });
    const [y2026] = runScenario(
      profile,
      newScenarioWith(profile, bothRetiringIn(2050)),
    ).years;
    // $30,000 left, split 20:30.
    expect(y2026?.people.first).toMatchObject({
      rrsp: { contributions: 5_000 },
      nonRegistered: { contributions: 12_000 },
    });
    expect(y2026?.people.second).toMatchObject({
      rrsp: { contributions: 5_000 },
      nonRegistered: { contributions: 18_000 },
    });
  });
});
