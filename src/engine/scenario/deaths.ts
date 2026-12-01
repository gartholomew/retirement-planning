import {
  eachPartner,
  type HouseholdProfile,
  type PerPartner,
} from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario/scenario";

/** When each person dies: on 31 December of the year they reach their death age. */
export interface Deaths {
  yearByPerson: PerPartner<number>;
  /** The year of the last death, whoever's it is. */
  lastDeathYear: number;
}

export function deathsOf(
  { people }: HouseholdProfile,
  { assumptions }: Scenario,
): Deaths {
  const yearByPerson = eachPartner(
    (partner) => people[partner].born.year + assumptions.deathAges[partner],
  );
  return {
    yearByPerson,
    lastDeathYear: Math.max(yearByPerson.first, yearByPerson.second),
  };
}
