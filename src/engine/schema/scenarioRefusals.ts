import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import {
  partners,
  type Partner,
  type PerPartner,
} from "@/engine/schema/partners";
import type {
  Assumptions,
  EquityPayout,
  MortgagePrepayment,
  PersonLevers,
  Scenario,
} from "@/engine/schema/scenario";
import {
  scenarioLimits,
  type Range,
  type ScenarioLimits,
} from "@/engine/schema/scenarioLimits";

/** A value a scenario can't hold, at its place in the scenario, and why. */
interface Refusal {
  path: Path;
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
  return [
    ...headlineRefusals(scenario, limits),
    ...refusalIfOutside(
      limits.retirementSpending,
      scenario.retirementSpending,
      ["retirementSpending"],
    ),
    ...partners.flatMap((partner) =>
      leverRefusals(scenario.people[partner], limits.people[partner], [
        "people",
        partner,
      ]),
    ),
    ...assumptionRefusals(scenario.assumptions, limits.assumptions),
    ...equityPayoutRefusals(scenario.equityPayout, limits.equityPayoutYear),
    ...prepaymentRefusals(
      scenario.mortgagePrepayments,
      limits.mortgagePrepaymentYear,
    ),
    ...scenario.oneTimeCosts.flatMap(({ year }, i) =>
      refusalIfOutside(limits.oneTimeCostYear, year, [
        "oneTimeCosts",
        i,
        "year",
      ]),
    ),
  ];
}

type Path = (string | number)[];

/** The date solver needs someone working, whose retirement date it can find. */
function headlineRefusals(
  { headline }: Scenario,
  { people }: ScenarioLimits,
): Refusal[] {
  const someoneWorking = partners.some(
    (partner) => people[partner].plannedRetirementYear,
  );
  return headline === "earliestRetirementDate" && !someoneWorking
    ? [{ path: ["headline"], message: "No retirement date to solve for" }]
    : [];
}

function leverRefusals(
  levers: PersonLevers,
  { plannedRetirementYear, ...ranges }: ScenarioLimits["people"][Partner],
  path: Path,
): Refusal[] {
  return [
    ...retirementYearRefusals(
      levers.plannedRetirementYear,
      plannedRetirementYear,
      [...path, "plannedRetirementYear"],
    ),
    ...rangeRefusals(levers, ranges, path),
  ];
}

/** Someone working retires within their years. Someone already retired, who has none, has no retirement date. */
function retirementYearRefusals(
  year: number | null,
  years: Range | null,
  path: Path,
): Refusal[] {
  if (years) return refusalIfOutside(years, year, path);
  return year === null
    ? []
    : [{ path, message: "None for someone already retired" }];
}

function assumptionRefusals(
  assumptions: Assumptions,
  { deathAges, ...ranges }: ScenarioLimits["assumptions"],
): Refusal[] {
  return [
    ...rangeRefusals(assumptions, ranges, ["assumptions"]),
    ...partners.flatMap((partner) =>
      refusalIfOutside(deathAges[partner], assumptions.deathAges[partner], [
        "assumptions",
        "deathAges",
        partner,
      ]),
    ),
  ];
}

/** Only someone holding employer shares has a payout, within its holder's years. */
function equityPayoutRefusals(
  payout: EquityPayout | null,
  years: PerPartner<Range | null>,
): Refusal[] {
  if (!payout) return [];
  const range = years[payout.holder];
  if (!range)
    return [
      { path: ["equityPayout", "holder"], message: "Holds no employer shares" },
    ];
  return refusalIfOutside(range, payout.year, ["equityPayout", "year"]);
}

/** Prepayments need a mortgage, and come one a year within its years, each at least the minimum. */
function prepaymentRefusals(
  prepayments: MortgagePrepayment[],
  years: Range | null,
): Refusal[] {
  if (!prepayments.length) return [];
  if (!years)
    return [{ path: ["mortgagePrepayments"], message: "Needs a mortgage" }];
  return prepayments.flatMap(({ year, amount }, i) => {
    const path = ["mortgagePrepayments", i];
    const refusals = refusalIfOutside(years, year, [...path, "year"]);
    if (prepayments.findIndex((other) => other.year === year) !== i)
      refusals.push({ path: [...path, "year"], message: "One a year" });
    // An amount isn't one of the scenario limits: its highest is what the prepayment privilege allows that year,
    // which the projection cuts a larger amount to.
    if (amount < MINIMUM_PREPAYMENT)
      refusals.push({
        path: [...path, "amount"],
        message: `At least ${String(MINIMUM_PREPAYMENT)}`,
      });
    return refusals;
  });
}

/** Each value outside its range, skipping any value with no range. */
function rangeRefusals<Key extends string>(
  values: NoInfer<Record<Key, number>>,
  ranges: Record<Key, Range | null>,
  path: Path,
): Refusal[] {
  return keysOf(ranges).flatMap((key) => {
    const range = ranges[key];
    return range ? refusalIfOutside(range, values[key], [...path, key]) : [];
  });
}

/** A refusal for a value outside its range, which null always is. */
function refusalIfOutside(
  { min, max }: Range,
  value: number | null,
  path: Path,
): Refusal[] {
  return value === null || value < min || value > max
    ? [{ path, message: `From ${String(min)} to ${String(max)}` }]
    : [];
}

const MINIMUM_PREPAYMENT = 100;

const keysOf = <T extends object>(object: T) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.keys types its keys as strings, but they're the object's own.
  Object.keys(object) as (keyof T)[];
