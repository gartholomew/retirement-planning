import { describe, expect, test } from "vitest";
import { testHouseholds } from "@/engine/exampleHousehold.helpers.test";
import { partnerKeys, type PerPartner } from "@/engine/householdProfile";
import type { PersonYear } from "@/engine/projection/projectionYear";
import type { RegisteredAccountYear } from "@/engine/projection/investments";
import { runScenario } from "@/engine/projection/runScenario";
import { ruleBook } from "@/engine/ruleBook";

// What holds in every year of every test household's projection. toBeCloseTo checks to the cent by default.
describe.each(Object.entries(testHouseholds))(
  "the projection with %s",
  (_household, { householdProfile, scenario }) => {
    const { years } = runScenario(householdProfile, scenario);
    const { inflation, wageGrowth } = scenario.assumptions;
    const scenarioRuleBook = ruleBook({
      inflation: () => inflation,
      wageGrowth: () => wageGrowth,
    });

    test("reconciles each account every year", () => {
      for (const { year, people } of years)
        for (const partnerKey of partnerKeys)
          for (const kind of accountKinds) {
            const account = people[partnerKey][kind];
            expect(
              account.start +
                account.contributions +
                account.return -
                account.withdrawals,
              `${String(year)} ${partnerKey} ${kind}`,
            ).toBeCloseTo(account.end);
          }
    });

    test("pays each year's spending, contributions, tax and payroll deductions from its pay and withdrawals, short by the shortfall left", () => {
      for (const { year, people, spending, shortfallLeft } of years) {
        const pay = people.partnerA.pay + people.partnerB.pay;
        const withdrawals = total(accountKinds, (kind) =>
          withdrawalsFrom(kind, people),
        );
        const contributions = total(accountKinds, (kind) =>
          contributionsTo(kind, people),
        );
        const taxAndPayrollDeductions = total(
          [people.partnerA, people.partnerB],
          ({ federalTax, bcTax, oasRecoveryTax, payrollDeductions }) =>
            federalTax + bcTax + oasRecoveryTax + payrollDeductions,
        );
        expect(pay + withdrawals + shortfallLeft, String(year)).toBeCloseTo(
          spending + contributions + taxAndPayrollDeductions,
        );
      }
    });

    test("never has a tax below $0", () => {
      for (const { year, people } of years)
        for (const partnerKey of partnerKeys)
          for (const tax of ["federalTax", "bcTax", "oasRecoveryTax"] as const)
            expect(
              people[partnerKey][tax],
              `${String(year)} ${partnerKey} ${tax}`,
            ).toBeGreaterThanOrEqual(0);
    });

    test("never takes an account below $0", () => {
      for (const { year, people } of years)
        for (const partnerKey of partnerKeys)
          for (const kind of accountKinds)
            expect(
              people[partnerKey][kind].end,
              `${String(year)} ${partnerKey} ${kind}`,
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

    test("never contributes more to an RRSP or TFSA than its contribution room", () => {
      for (const { year, people } of years)
        for (const partnerKey of partnerKeys)
          for (const kind of ["rrsp", "tfsa"] as const) {
            const { contributions, contributionRoom } =
              people[partnerKey][kind];
            expect(
              contributions,
              `${String(year)} ${partnerKey} ${kind}`,
            ).toBeLessThanOrEqual(Math.max(contributionRoom, 0));
          }
    });

    test("contributes to no TFSA or non-registered account until the RRSP contribution room of everyone under 65 is full", () => {
      for (const { year, people } of years)
        if (
          contributionsTo("tfsa", people) +
            contributionsTo("nonRegistered", people) >
          cent
        )
          for (const partnerKey of partnerKeys)
            if (year < householdProfile.people[partnerKey].born.year + 65)
              expect(
                contributionRoomAfterContributions(people[partnerKey].rrsp),
                `${String(year)} ${partnerKey}`,
              ).toBeLessThan(cent);
    });

    test("fills all TFSA contribution room before non-registered", () => {
      for (const { year, people } of years)
        if (contributionsTo("nonRegistered", people) > cent)
          for (const partnerKey of partnerKeys)
            expect(
              contributionRoomAfterContributions(people[partnerKey].tfsa),
              `${String(year)} ${partnerKey}`,
            ).toBeLessThan(cent);
    });

    test("empties non-registered before drawing a shortfall from an RRSP, a RRIF or a TFSA", () => {
      for (const { year, people } of years)
        if (
          shortfallDrawnFrom("rrsp", people) +
            shortfallDrawnFrom("tfsa", people) >
          cent
        )
          for (const partnerKey of partnerKeys)
            expect(
              people[partnerKey].nonRegistered.end,
              `${String(year)} ${partnerKey}`,
            ).toBe(0);
    });

    test("empties each RRSP or RRIF before drawing from a TFSA", () => {
      for (const { year, people } of years)
        if (shortfallDrawnFrom("tfsa", people) > cent)
          for (const partnerKey of partnerKeys)
            expect(
              people[partnerKey].rrsp.end,
              `${String(year)} ${partnerKey}`,
            ).toBe(0);
    });

    test("gives each TFSA withdrawal back as contribution room the next 1 January, on top of the year's TFSA dollar limit", () => {
      for (const [index, { year, people }] of years.entries()) {
        const nextPeople = years[index + 1]?.people;
        if (!nextPeople) continue;
        for (const partnerKey of partnerKeys) {
          const { tfsa } = people[partnerKey];
          expect(
            nextPeople[partnerKey].tfsa.contributionRoom,
            `${String(year + 1)} ${partnerKey}`,
          ).toBeCloseTo(
            contributionRoomAfterContributions(tfsa) +
              tfsa.withdrawals +
              scenarioRuleBook.tfsaDollarLimitIn(year + 1),
          );
        }
      }
    });

    test("contributes to no RRIF in a year with a RRIF minimum", () => {
      for (const { year, people } of years)
        for (const partnerKey of partnerKeys)
          if (people[partnerKey].rrifMinimum > 0)
            expect(
              people[partnerKey].rrsp.contributions,
              `${String(year)} ${partnerKey}`,
            ).toBe(0);
    });

    test("keeps having a RRIF minimum every year once it has had one, while the RRIF holds anything", () => {
      for (const [index, { year, people }] of years.entries()) {
        const nextPeople = years[index + 1]?.people;
        if (!nextPeople) continue;
        for (const partnerKey of partnerKeys)
          if (
            people[partnerKey].rrifMinimum > 0 &&
            nextPeople[partnerKey].rrsp.start > 0
          )
            expect(
              nextPeople[partnerKey].rrifMinimum,
              `${String(year + 1)} ${partnerKey}`,
            ).toBeGreaterThan(0);
      }
    });

    test("withdraws at least the RRIF minimum every year", () => {
      for (const { year, people } of years)
        for (const partnerKey of partnerKeys)
          expect(
            people[partnerKey].rrsp.withdrawals,
            `${String(year)} ${partnerKey}`,
          ).toBeGreaterThanOrEqual(people[partnerKey].rrifMinimum);
    });
  },
);

const accountKinds = ["rrsp", "tfsa", "nonRegistered"] as const;
type AccountKind = (typeof accountKinds)[number];

// Rounding can leave a total a tiny fraction of a cent off $0.
const cent = 0.01;

/** The contribution room left once the year's contributions are made, below $0 for someone who contributed too much. */
const contributionRoomAfterContributions = ({
  contributionRoom,
  contributions,
}: RegisteredAccountYear) => contributionRoom - contributions;

/** Both people's contributions to one kind of account. */
const contributionsTo = (
  kind: AccountKind,
  { partnerA, partnerB }: PerPartner<PersonYear>,
) => partnerA[kind].contributions + partnerB[kind].contributions;

/** Both people's withdrawals from one kind of account. */
const withdrawalsFrom = (
  kind: AccountKind,
  { partnerA, partnerB }: PerPartner<PersonYear>,
) => partnerA[kind].withdrawals + partnerB[kind].withdrawals;

/** Both people's withdrawals from one kind of account beyond their RRIF minimums, which only a shortfall asks for. */
const shortfallDrawnFrom = (
  kind: AccountKind,
  people: PerPartner<PersonYear>,
) =>
  withdrawalsFrom(kind, people) -
  (kind === "rrsp"
    ? people.partnerA.rrifMinimum + people.partnerB.rrifMinimum
    : 0);

const total = <T>(items: readonly T[], amount: (item: T) => number) =>
  items.reduce((sum, item) => sum + amount(item), 0);
