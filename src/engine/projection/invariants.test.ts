import { describe, expect, test } from "vitest";
import { exampleScenario } from "@/engine/exampleHousehold";
import {
  testHouseholds,
  withChanges,
} from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/newScenario";
import type { HouseholdYear } from "@/engine/projection/householdYear";
import { runScenario } from "@/engine/projection/runScenario";
import { partners } from "@/engine/schema";

// What holds in every year of every test household's projection. toBeCloseTo checks to the cent by default.
describe.each(Object.entries(testHouseholds))(
  "the projection with %s",
  (household, profile) => {
    // The example household projects its own scenario, and every other household its new scenario.
    const scenario =
      household === "the example household"
        ? exampleScenario
        : newScenario(profile);
    const { years, lowestPoint, whatsLeft } = runScenario(profile, scenario);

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

    test("never takes an account below $0", () => {
      for (const { year, people } of years)
        for (const partner of partners)
          for (const kind of accountKinds)
            expect(
              people[partner][kind].end,
              `${String(year)} ${partner} ${kind}`,
            ).toBeGreaterThanOrEqual(0);
    });

    test("gives a lowest point and what's left that their year's price index takes back to its investments", () => {
      for (const householdYear of years) {
        const { year, priceIndex } = householdYear;
        const investments = investmentsAtEnd(householdYear);
        if (year === lowestPoint?.year)
          expect(lowestPoint.amount * priceIndex, "lowest point").toBeCloseTo(
            investments.total,
          );
        if (householdYear === years.at(-1)) {
          expect(whatsLeft.amount * priceIndex, "what's left").toBeCloseTo(
            investments.total,
          );
          expect(whatsLeft.rrsp * priceIndex, "RRSPs").toBeCloseTo(
            investments.rrsp,
          );
        }
      }
    });

    test("at zero inflation, gives a lowest point and what's left equal to their year's investments", () => {
      const atZeroInflation = runScenario(
        profile,
        withChanges(scenario, { assumptions: { inflation: 0 } }),
      );
      for (const householdYear of atZeroInflation.years) {
        const investments = investmentsAtEnd(householdYear);
        if (householdYear.year === atZeroInflation.lowestPoint?.year)
          expect(
            atZeroInflation.lowestPoint.amount,
            "lowest point",
          ).toBeCloseTo(investments.total);
        if (householdYear === atZeroInflation.years.at(-1)) {
          expect(atZeroInflation.whatsLeft.amount, "what's left").toBeCloseTo(
            investments.total,
          );
          expect(atZeroInflation.whatsLeft.rrsp, "RRSPs").toBeCloseTo(
            investments.rrsp,
          );
        }
      }
    });
  },
);

const accountKinds = ["rrsp", "tfsa", "nonRegistered"] as const;

/** What every account holds at the end of a household year, in future dollars, and the part in RRSPs. */
const investmentsAtEnd = ({ people }: HouseholdYear) => ({
  total: sum(
    partners.flatMap((partner) =>
      accountKinds.map((kind) => people[partner][kind].end),
    ),
  ),
  rrsp: sum(partners.map((partner) => people[partner].rrsp.end)),
});

const sum = (amounts: number[]) =>
  amounts.reduce((total, amount) => total + amount, 0);
