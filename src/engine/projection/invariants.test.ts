import { describe, expect, test } from "vitest";
import { exampleScenario } from "@/engine/exampleHousehold";
import { testHouseholds } from "@/engine/exampleHousehold.helpers.test";
import { newScenario } from "@/engine/scenario";
import type { PersonYear } from "@/engine/projection/householdYear";
import { runScenario } from "@/engine/projection/runScenario";
import { partners, type PerPartner } from "@/engine/householdProfile";
import type { RegisteredAccountYear } from "@/engine/projection/investments";
import { ruleBook } from "@/engine/rules";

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
    const { inflation, wageGrowth } = scenario.assumptions;
    const rules = ruleBook({
      inflation: () => inflation,
      wageGrowth: () => wageGrowth,
    });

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

    test("never contributes more to an RRSP or TFSA than its room", () => {
      for (const { year, people } of years)
        for (const partner of partners)
          for (const kind of ["rrsp", "tfsa"] as const) {
            const { contributions, room } = people[partner][kind];
            expect(
              contributions,
              `${String(year)} ${partner} ${kind}`,
            ).toBeLessThanOrEqual(room);
          }
    });

    test("fills all RRSP room before TFSA room", () => {
      for (const { year, people } of years)
        if (contributionsTo("tfsa", people) > 0)
          for (const partner of partners)
            expect(
              roomLeftIn(people[partner].rrsp),
              `${String(year)} ${partner}`,
            ).toBeCloseTo(0);
    });

    test("fills all RRSP and TFSA room before non-registered", () => {
      for (const { year, people } of years)
        if (contributionsTo("nonRegistered", people) > 0)
          for (const partner of partners)
            for (const kind of ["rrsp", "tfsa"] as const)
              expect(
                roomLeftIn(people[partner][kind]),
                `${String(year)} ${partner} ${kind}`,
              ).toBeCloseTo(0);
    });

    test("gives each TFSA withdrawal back as room the next 1 January, on top of the year's TFSA dollar limit", () => {
      for (const [index, { year, people }] of years.entries()) {
        const nextPeople = years[index + 1]?.people;
        if (!nextPeople) continue;
        for (const partner of partners) {
          const { tfsa } = people[partner];
          expect(
            nextPeople[partner].tfsa.room,
            `${String(year + 1)} ${partner}`,
          ).toBeCloseTo(
            roomLeftIn(tfsa) +
              tfsa.withdrawals +
              rules.tfsaDollarLimitIn(year + 1),
          );
        }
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
  },
);

/** The room left once the year's contributions are made. */
const roomLeftIn = ({ room, contributions }: RegisteredAccountYear) =>
  room - contributions;

/** Both people's contributions to one kind of account. */
const contributionsTo = (
  kind: "tfsa" | "nonRegistered",
  { first, second }: PerPartner<PersonYear>,
) => first[kind].contributions + second[kind].contributions;

const accountKinds = ["rrsp", "tfsa", "nonRegistered"] as const;

const sum = (amounts: number[]) =>
  amounts.reduce((total, amount) => total + amount, 0);
