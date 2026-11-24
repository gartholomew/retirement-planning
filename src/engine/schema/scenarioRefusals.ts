import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import { partners } from "@/engine/schema/partners";
import type { Scenario } from "@/engine/schema/scenario";
import { scenarioLimits, type Range } from "@/engine/schema/scenarioLimits";

/** A value a scenario can't hold, at its place in the scenario, and why. */
interface Refusal {
  path: (string | number)[];
  message: string;
}

/**
 * What a scenario can't hold given its household profile: the scenario limits, and the rules that aren't limits. The
 * engine never sees a scenario with any.
 */
export function scenarioRefusals(
  profile: HouseholdProfile,
  scenario: Scenario,
): Refusal[] {
  const limits = scenarioLimits(profile, scenario);
  const refusals: Refusal[] = [];
  const refuse = (message: string, ...path: Refusal["path"]) => {
    refusals.push({ path, message });
  };
  // null holds only where there's no range.
  const holdWithin = (
    range: Range,
    value: number | null,
    ...path: Refusal["path"]
  ) => {
    if (value === null || value < range.min || value > range.max)
      refuse(`From ${String(range.min)} to ${String(range.max)}`, ...path);
  };

  if (
    scenario.headline === "earliestRetirementDate" &&
    partners.every((partner) => !limits.people[partner].plannedRetirementYear)
  )
    refuse("No retirement date to solve for", "headline");
  holdWithin(
    limits.retirementSpending,
    scenario.retirementSpending,
    "retirementSpending",
  );
  const { deathAges, ...assumptionRanges } = limits.assumptions;
  for (const partner of partners) {
    const levers = scenario.people[partner];
    const { plannedRetirementYear, ...fixedLeverRanges } =
      limits.people[partner];
    if (plannedRetirementYear)
      holdWithin(
        plannedRetirementYear,
        levers.plannedRetirementYear,
        "people",
        partner,
        "plannedRetirementYear",
      );
    else if (levers.plannedRetirementYear !== null)
      refuse(
        "None for someone already retired",
        "people",
        partner,
        "plannedRetirementYear",
      );
    for (const lever of keysOf(fixedLeverRanges))
      holdWithin(
        fixedLeverRanges[lever],
        levers[lever],
        "people",
        partner,
        lever,
      );
    holdWithin(
      deathAges[partner],
      scenario.assumptions.deathAges[partner],
      "assumptions",
      "deathAges",
      partner,
    );
  }
  for (const assumption of keysOf(assumptionRanges)) {
    const range = assumptionRanges[assumption];
    if (range)
      holdWithin(
        range,
        scenario.assumptions[assumption],
        "assumptions",
        assumption,
      );
  }

  const { equityPayout, mortgagePrepayments } = scenario;
  if (equityPayout) {
    const payoutYear = limits.equityPayoutYear[equityPayout.holder];
    if (payoutYear)
      holdWithin(payoutYear, equityPayout.year, "equityPayout", "year");
    else refuse("Holds no employer shares", "equityPayout", "holder");
  }
  const prepaymentYear = limits.mortgagePrepaymentYear;
  if (!prepaymentYear && mortgagePrepayments.length)
    refuse("Needs a mortgage", "mortgagePrepayments");
  else if (prepaymentYear)
    mortgagePrepayments.forEach(({ year, amount }, i) => {
      holdWithin(prepaymentYear, year, "mortgagePrepayments", i, "year");
      if (mortgagePrepayments.findIndex((other) => other.year === year) !== i)
        refuse("One a year", "mortgagePrepayments", i, "year");
      // An amount isn't one of the scenario limits: its highest is what the prepayment privilege allows that year,
      // which the projection cuts a larger amount to.
      if (amount < MINIMUM_PREPAYMENT)
        refuse(
          `At least ${String(MINIMUM_PREPAYMENT)}`,
          "mortgagePrepayments",
          i,
          "amount",
        );
    });
  scenario.oneTimeCosts.forEach(({ year }, i) => {
    holdWithin(limits.oneTimeCostYear, year, "oneTimeCosts", i, "year");
  });
  return refusals;
}

const MINIMUM_PREPAYMENT = 100;

const keysOf = <T extends object>(object: T) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.keys types its keys as strings, but they're the object's own.
  Object.keys(object) as (keyof T)[];
