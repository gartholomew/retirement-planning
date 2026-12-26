import { describe, expect, test } from "vitest";
import { exampleScenario } from "@/engine/exampleHousehold";
import { testHouseholds } from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/scenario";
import { runScenario } from "@/engine/projection/runScenario";
import { partners } from "@/engine/householdProfile";

// What holds in every year of every test household's projection. toBeCloseTo checks to the cent by default.
describe.each(Object.entries(testHouseholds))(
  "the projection with %s",
  (household, profile) => {
    // The example household projects its own scenario, and every other household its new scenario.
    const scenario =
      household === "the example household"
        ? exampleScenario
        : newScenario(profile);
    const { years } = runScenario(profile, scenario);

    test("reconciles each account every year", () => {
      for (const { year, people } of years)
        for (const partner of partners)
          for (const kind of accountKinds) {
            const account = people[partner][kind];
            expect(
              account.start +
                account.contributions +
                account.return -
                account.withdrawals,
              `${String(year)} ${partner} ${kind}`,
            ).toBeCloseTo(account.end);
          }
    });

    test("pays each year's spending and contributions from its pay and withdrawals, short by the shortfall left", () => {
      for (const { year, people, spending, shortfallLeft } of years) {
        const accounts = partners.flatMap((partner) =>
          accountKinds.map((kind) => people[partner][kind]),
        );
        const pay = people.first.pay + people.second.pay;
        const withdrawals = sum(accounts.map((account) => account.withdrawals));
        const contributions = sum(
          accounts.map((account) => account.contributions),
        );
        expect(pay + withdrawals + shortfallLeft, String(year)).toBeCloseTo(
          spending + contributions,
        );
      }
    });

    test("never contributes more to an RRSP than its room", () => {
      for (const { year, people } of years)
        for (const partner of partners) {
          const { contributions, room } = people[partner].rrsp;
          expect(
            contributions,
            `${String(year)} ${partner}`,
          ).toBeLessThanOrEqual(room);
        }
    });

    test("fills all RRSP room before non-registered", () => {
      for (const { year, people } of years)
        if (
          partners.some(
            (partner) => people[partner].nonRegistered.contributions > 0,
          )
        )
          for (const partner of partners)
            expect(
              people[partner].rrsp.contributions,
              `${String(year)} ${partner}`,
            ).toBeCloseTo(people[partner].rrsp.room);
    });

    test("never takes an account below $0", () => {
      for (const { year, people } of years)
        for (const partner of partners)
          for (const kind of accountKinds)
            expect(
              people[partner][kind].end,
              `${String(year)} ${partner} ${kind}`,
            ).toBeGreaterThanOrEqual(0);
    });
  },
);

const accountKinds = ["rrsp", "tfsa", "nonRegistered"] as const;

const sum = (amounts: number[]) =>
  amounts.reduce((total, amount) => total + amount, 0);
