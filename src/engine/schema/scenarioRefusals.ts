import { payoffMonth } from "@/engine/mortgage";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import { partners, type Partner } from "@/engine/schema/partners";
import type { Scenario } from "@/engine/schema/scenario";

interface Refusal {
  path: PropertyKey[];
  message: string;
}

/** What a scenario can't hold given its household profile. The engine never sees a scenario with any. */
export function scenarioRefusals(
  { people, mortgage, balanceDate }: HouseholdProfile,
  scenario: Scenario,
): Refusal[] {
  const refusals: Refusal[] = [];
  const refuse = (path: PropertyKey[], message: string) => {
    refusals.push({ path, message });
  };
  // Deaths fall on 31 December of the year a person reaches their death age.
  const deathYear = (partner: Partner) =>
    people[partner].born.year + scenario.assumptions.deathAges[partner];
  // One-time items land in the first period, which is empty when the balance date is in December.
  const firstYear =
    balanceDate.month === 12 ? balanceDate.year + 1 : balanceDate.year;
  const lastYear = Math.max(...partners.map(deathYear));

  if (
    scenario.solveFor === "date" &&
    partners.every((partner) => people[partner].retired)
  )
    refuse(["solveFor"], "No retirement date to solve for");
  for (const partner of partners) {
    if (deathYear(partner) < balanceDate.year)
      refuse(["assumptions", "deathAges", partner], "Before the balance date");
    const { retired, born } = people[partner];
    const { retirementYear } = scenario.people[partner];
    if (retired) {
      if (retirementYear !== null)
        refuse(
          ["people", partner, "retirementYear"],
          "None for someone already retired",
        );
    } else if (
      retirementYear === null ||
      retirementYear <= balanceDate.year ||
      retirementYear > born.year + 70
    )
      refuse(
        ["people", partner, "retirementYear"],
        "From the year after the balance date to the year they turn 70",
      );
  }

  const payout = scenario.equityPayout;
  if (payout) {
    if (!people[payout.holder].employerShares)
      refuse(["equityPayout", "holder"], "Holds no employer shares");
    if (payout.year < firstYear || payout.year > deathYear(payout.holder))
      refuse(
        ["equityPayout", "year"],
        "From the first period's year to the year of their death",
      );
  }

  const lastPrepaymentYear =
    mortgage && payoffMonth(mortgage, balanceDate).year;
  scenario.mortgagePrepayments.forEach(({ year }, i) => {
    if (!lastPrepaymentYear)
      refuse(["mortgagePrepayments", i], "Needs a mortgage");
    // The first period's 1 January has passed, so prepayments start the year after the balance date.
    else if (year <= balanceDate.year || year > lastPrepaymentYear)
      refuse(
        ["mortgagePrepayments", i, "year"],
        "From the year after the balance date until the mortgage ends",
      );
    if (
      scenario.mortgagePrepayments.findIndex((other) => other.year === year) !==
      i
    )
      refuse(["mortgagePrepayments", i, "year"], "One a year");
  });

  scenario.oneTimeCosts.forEach(({ year }, i) => {
    if (year < firstYear || year > lastYear)
      refuse(
        ["oneTimeCosts", i, "year"],
        "From the first period's year to the year of the last death",
      );
  });
  return refusals;
}
