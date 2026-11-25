import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import { partners, type PerPartner } from "@/engine/schema/partners";
import {
  scenarioSchema,
  type Assumptions,
  type EquityPayout,
  type MortgagePrepayment,
  type PersonLevers,
  type Scenario,
} from "@/engine/schema/scenario";
import {
  scenarioLimits,
  type PersonLeverLimits,
  type Range,
  type ScenarioLimits,
} from "@/engine/schema/scenarioLimits";
import { z } from "@/engine/zod";

/** A value the scenario can't hold: where it is, and why. */
interface Refusal {
  path: Path;
  message: string;
}

/** Every value the scenario schema, a scenario limit or another rule refuses. The engine only runs a scenario with none. */
export function scenarioRefusals(
  profile: HouseholdProfile,
  scenario: Scenario,
): Refusal[] {
  // The limits are worked out from the scenario, so they're checked only once it passes the scenario schema.
  const result = looseScenarioSchema.safeParse(scenario);
  if (!result.success)
    return result.error.issues.map(({ path, message }) => ({ path, message }));
  const limits = scenarioLimits(profile, scenario);
  return [
    ...headlineRefusals(scenario, limits),
    ...refusalsIfOutside(
      limits.retirementSpending,
      scenario.retirementSpending,
      ["retirementSpending"],
    ),
    ...partners.flatMap((partner) =>
      personLeverRefusals(scenario.people[partner], limits.people[partner], [
        "people",
        partner,
      ]),
    ),
    ...assumptionRefusals(scenario.assumptions, limits.assumptions),
    ...oneTimeEventRefusals(scenario, limits),
  ];
}

type Path = PropertyKey[];

/** Solving for the earliest retirement date needs someone still working. */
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

function personLeverRefusals(
  levers: PersonLevers,
  { plannedRetirementYear, ...ranges }: PersonLeverLimits,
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

/** A working person's retirement date is within their range. Someone already retired has neither. */
function retirementYearRefusals(
  year: number | null,
  range: Range | null,
  path: Path,
): Refusal[] {
  if (range) return refusalsIfOutside(range, year, path);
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
      refusalsIfOutside(deathAges[partner], assumptions.deathAges[partner], [
        "assumptions",
        "deathAges",
        partner,
      ]),
    ),
  ];
}

function oneTimeEventRefusals(
  { equityPayout, mortgagePrepayments, oneTimeCosts }: Scenario,
  limits: ScenarioLimits,
): Refusal[] {
  return [
    ...equityPayoutRefusals(equityPayout, limits.equityPayoutYear),
    ...prepaymentRefusals(mortgagePrepayments, limits.mortgagePrepaymentYear),
    ...oneTimeCosts.flatMap(({ year }, i) =>
      refusalsIfOutside(limits.oneTimeCostYear, year, [
        "oneTimeCosts",
        i,
        "year",
      ]),
    ),
  ];
}

/** The payout's holder holds employer shares, and its year is within their range. */
function equityPayoutRefusals(
  payout: EquityPayout | null,
  rangeByHolder: PerPartner<Range | null>,
): Refusal[] {
  if (!payout) return [];
  const range = rangeByHolder[payout.holder];
  if (!range)
    return [
      { path: ["equityPayout", "holder"], message: "Holds no employer shares" },
    ];
  return refusalsIfOutside(range, payout.year, ["equityPayout", "year"]);
}

/** Prepayments need a mortgage. Each is within its range of years, at most one a year, and at least the minimum. */
function prepaymentRefusals(
  prepayments: MortgagePrepayment[],
  range: Range | null,
): Refusal[] {
  if (!prepayments.length) return [];
  if (!range)
    return [{ path: ["mortgagePrepayments"], message: "Needs a mortgage" }];
  return prepayments.flatMap(({ year, amount }, i) => {
    const path = ["mortgagePrepayments", i];
    const refusals = refusalsIfOutside(range, year, [...path, "year"]);
    if (prepayments.findIndex((other) => other.year === year) !== i)
      refusals.push({ path: [...path, "year"], message: "One a year" });
    // The amount has no scenario limit: the projection cuts it to what the prepayment privilege allows that year.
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
    return range ? refusalsIfOutside(range, values[key], [...path, key]) : [];
  });
}

/** A refusal for a value that's null or outside its range. */
function refusalsIfOutside(
  { min, max }: Range,
  value: number | null,
  path: Path,
): Refusal[] {
  return value === null || value < min || value > max
    ? [{ path, message: `From ${String(min)} to ${String(max)}` }]
    : [];
}

const MINIMUM_PREPAYMENT = 100;

// Lets other top-level keys through, since the stored plan checks a saved scenario's id and name.
const looseScenarioSchema = z.looseObject(scenarioSchema.shape);

const keysOf = <T extends object>(object: T) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.keys types its keys as strings, but they're the object's own.
  Object.keys(object) as (keyof T)[];
