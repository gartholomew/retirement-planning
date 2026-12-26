import { describe, expect, test } from "vitest";
import { testHouseholds } from "@/engine/exampleHousehold.helpers.test";
import {
  eachPartner,
  partners,
  type HouseholdProfile,
  type Partner,
  type PerPartner,
} from "@/engine/householdProfile";
import type {
  HouseholdYear,
  PersonYear,
} from "@/engine/projection/householdYear";
import type { RegisteredAccountYear } from "@/engine/projection/investments";
import { runScenario } from "@/engine/projection/runScenario";
import { ruleBook } from "@/engine/rules";

// What holds in every year of every test household's projection. toBeCloseTo checks to the cent by default.
describe.each(Object.entries(testHouseholds))(
  "the projection with %s",
  (_household, { profile, scenario }) => {
    const { years } = runScenario(profile, scenario);
    const { inflation, wageGrowth } = scenario.assumptions;
    const rules = ruleBook({
      inflation: () => inflation,
      wageGrowth: () => wageGrowth,
    });
    const conversionYear = eachPartner((partner) =>
      conversionYearOf(partner, profile, years),
    );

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
        const pay = people.first.pay + people.second.pay;
        const withdrawals = total(accountKinds, (kind) =>
          withdrawalsFrom(kind, people),
        );
        const contributions = total(accountKinds, (kind) =>
          contributionsTo(kind, people),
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

    test("never contributes in a year that withdraws more than the RRIF minimums", () => {
      for (const { year, people } of years)
        if (
          total(accountKinds, (kind) => shortfallDrawnFrom(kind, people)) > cent
        )
          expect(
            total(accountKinds, (kind) => contributionsTo(kind, people)),
            String(year),
          ).toBe(0);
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

    test("fills the room of every RRSP that isn't yet a RRIF before TFSA room or non-registered", () => {
      for (const { year, people } of years)
        if (
          contributionsTo("tfsa", people) +
            contributionsTo("nonRegistered", people) >
          cent
        )
          for (const partner of partners)
            if (year < conversionYear[partner])
              expect(
                roomLeftIn(people[partner].rrsp),
                `${String(year)} ${partner}`,
              ).toBeCloseTo(0);
    });

    test("fills all TFSA room before non-registered", () => {
      for (const { year, people } of years)
        if (contributionsTo("nonRegistered", people) > cent)
          for (const partner of partners)
            expect(
              roomLeftIn(people[partner].tfsa),
              `${String(year)} ${partner}`,
            ).toBeCloseTo(0);
    });

    test("empties non-registered before drawing a shortfall from an RRSP, a RRIF or a TFSA", () => {
      for (const { year, people } of years)
        if (
          shortfallDrawnFrom("rrsp", people) +
            shortfallDrawnFrom("tfsa", people) >
          cent
        )
          for (const partner of partners)
            expect(
              people[partner].nonRegistered.end,
              `${String(year)} ${partner}`,
            ).toBe(0);
    });

    test("empties each RRSP or RRIF before drawing from a TFSA", () => {
      for (const { year, people } of years)
        if (shortfallDrawnFrom("tfsa", people) > cent)
          for (const partner of partners)
            expect(people[partner].rrsp.end, `${String(year)} ${partner}`).toBe(
              0,
            );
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

    test("contributes to no RRSP from the year it becomes a RRIF", () => {
      for (const { year, people } of years)
        for (const partner of partners)
          if (year >= conversionYear[partner])
            expect(
              people[partner].rrsp.contributions,
              `${String(year)} ${partner}`,
            ).toBe(0);
    });

    test("has a RRIF minimum in every year after an RRSP becomes a RRIF, and in none before", () => {
      for (const { year, people } of years)
        for (const partner of partners) {
          const { rrifMinimum, rrsp } = people[partner];
          expect(rrifMinimum > 0, `${String(year)} ${partner}`).toBe(
            year > conversionYear[partner] && rrsp.start > 0,
          );
        }
    });

    test("withdraws at least the RRIF minimum every year", () => {
      for (const { year, people } of years)
        for (const partner of partners)
          expect(
            people[partner].rrsp.withdrawals,
            `${String(year)} ${partner}`,
          ).toBeGreaterThanOrEqual(people[partner].rrifMinimum);
    });
  },
);

/**
 * The year a person's RRSP must become a RRIF, read from the projection: the first at 65 or older without career pay,
 * or the one they turn 71 in. For someone already retired, it can be before the projection.
 */
function conversionYearOf(
  partner: Partner,
  { people }: HouseholdProfile,
  years: HouseholdYear[],
) {
  const { born, retired } = people[partner];
  if (retired) return born.year + 65;
  return (
    years.find(({ year, people }) => {
      const age = year - born.year;
      return age === 71 || (age >= 65 && people[partner].pay === 0);
    })?.year ?? Infinity
  );
}

const accountKinds = ["rrsp", "tfsa", "nonRegistered"] as const;
type AccountKind = (typeof accountKinds)[number];

// Rounding can leave a total a tiny fraction of a cent off $0.
const cent = 0.01;

/** The room left once the year's contributions are made. */
const roomLeftIn = ({ room, contributions }: RegisteredAccountYear) =>
  room - contributions;

/** Both people's contributions to one kind of account. */
const contributionsTo = (
  kind: AccountKind,
  { first, second }: PerPartner<PersonYear>,
) => first[kind].contributions + second[kind].contributions;

/** Both people's withdrawals from one kind of account. */
const withdrawalsFrom = (
  kind: AccountKind,
  { first, second }: PerPartner<PersonYear>,
) => first[kind].withdrawals + second[kind].withdrawals;

/** Both people's withdrawals from one kind of account beyond their RRIF minimums, which only a shortfall asks for. */
const shortfallDrawnFrom = (
  kind: AccountKind,
  people: PerPartner<PersonYear>,
) =>
  withdrawalsFrom(kind, people) -
  (kind === "rrsp" ? people.first.rrifMinimum + people.second.rrifMinimum : 0);

const total = <T>(items: readonly T[], amount: (item: T) => number) =>
  items.reduce((sum, item) => sum + amount(item), 0);
