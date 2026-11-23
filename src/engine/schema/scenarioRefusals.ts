import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import { partners } from "@/engine/schema/partners";
import type { Scenario } from "@/engine/schema/scenario";
import { scenarioRanges, type Range } from "@/engine/schema/scenarioRanges";

interface Refusal {
  path: PropertyKey[];
  message: string;
}

/** What a scenario can't hold given its household profile. The engine never sees a scenario with any. */
export function scenarioRefusals(
  profile: HouseholdProfile,
  scenario: Scenario,
): Refusal[] {
  const { people, assumptions, equityPayout, mortgagePrepayments } = scenario;
  const ranges = scenarioRanges(profile, assumptions.deathAges);
  const refusals: Refusal[] = [];
  const refuse = (path: PropertyKey[], message: string) => {
    refusals.push({ path, message });
  };
  const refuseOutside = (
    path: PropertyKey[],
    { min, max }: Range,
    value: number | null,
  ) => {
    if (value === null || value < min || value > max)
      refuse(path, `From ${String(min)} to ${String(max)}`);
  };

  if (
    scenario.headline === "earliestRetirementDate" &&
    partners.every((partner) => !ranges.retirementYear[partner])
  )
    refuse(["headline"], "No retirement date to solve for");
  for (const partner of partners) {
    refuseOutside(
      ["assumptions", "deathAges", partner],
      ranges.deathAge[partner],
      assumptions.deathAges[partner],
    );
    const path = ["people", partner, "retirementYear"];
    const { retirementYear } = people[partner];
    const range = ranges.retirementYear[partner];
    if (range) refuseOutside(path, range, retirementYear);
    else if (retirementYear !== null)
      refuse(path, "None for someone already retired");
  }
  if (equityPayout) {
    const { holder, year } = equityPayout;
    if (!profile.people[holder].employerShares)
      refuse(["equityPayout", "holder"], "Holds no employer shares");
    refuseOutside(
      ["equityPayout", "year"],
      ranges.equityPayoutYear[holder],
      year,
    );
  }
  mortgagePrepayments.forEach(({ year }, i) => {
    const path = ["mortgagePrepayments", i, "year"];
    if (ranges.prepaymentYear) refuseOutside(path, ranges.prepaymentYear, year);
    else refuse(["mortgagePrepayments", i], "Needs a mortgage");
    if (mortgagePrepayments.findIndex((other) => other.year === year) !== i)
      refuse(path, "One a year");
  });
  scenario.oneTimeCosts.forEach(({ year }, i) => {
    refuseOutside(["oneTimeCosts", i, "year"], ranges.oneTimeCostYear, year);
  });
  return refusals;
}
