import { payoffMonth } from "@/engine/mortgage";
import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import {
  partners,
  type Partner,
  type PerPartner,
} from "@/engine/schema/partners";

/** From `min` to `max`, both included. */
export interface Range {
  min: number;
  max: number;
}

/** The years and ages a scenario's levers can take, given the household's profile and its death ages. */
export interface ValidScenarioRanges {
  /** null for someone already retired, who has no retirement year. */
  retirementYear: PerPartner<Range | null>;
  deathAge: PerPartner<Range>;
  /** Keyed by the payout's holder. */
  equityPayoutYear: PerPartner<Range>;
  /** null when there's no mortgage. */
  prepaymentYear: Range | null;
  oneTimeCostYear: Range;
}

const eachPartner = <T>(value: (partner: Partner) => T): PerPartner<T> => ({
  first: value("first"),
  second: value("second"),
});

export function validScenarioRanges(
  { people, mortgage, balanceDate }: HouseholdProfile,
  deathAges: PerPartner<number>,
): ValidScenarioRanges {
  // Each person dies on 31 December of the year they reach their death age.
  const deathYear = (partner: Partner) =>
    people[partner].born.year + deathAges[partner];
  // One-time items land in the first period, which is empty when the balance date is in December.
  const firstPeriodYear =
    balanceDate.month === 12 ? balanceDate.year + 1 : balanceDate.year;
  return {
    retirementYear: eachPartner((partner) =>
      people[partner].retired
        ? null
        : { min: balanceDate.year + 1, max: people[partner].born.year + 70 },
    ),
    deathAge: eachPartner((partner) => ({
      min: balanceDate.year - people[partner].born.year,
      max: 120,
    })),
    equityPayoutYear: eachPartner((partner) => ({
      min: firstPeriodYear,
      max: deathYear(partner),
    })),
    // The first period's 1 January has passed, so prepayments start the year after the balance date.
    prepaymentYear: mortgage && {
      min: balanceDate.year + 1,
      max: payoffMonth(mortgage, balanceDate).year,
    },
    oneTimeCostYear: {
      min: firstPeriodYear,
      max: Math.max(...partners.map(deathYear)),
    },
  };
}
