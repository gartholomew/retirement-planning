import { deathYearOf } from "@/engine/deathAge";
import {
  eachPartner,
  type HouseholdProfile,
  type PerPartner,
} from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario/scenario";

/** When each person dies. */
export interface Deaths {
  yearByPerson: PerPartner<number>;
  /** The year of the last death, whoever's it is. */
  lastDeathYear: number;
}

export function deathsOf(
  { people }: HouseholdProfile,
  { assumptions }: Scenario,
): Deaths {
  const yearByPerson = eachPartner((partner) =>
    deathYearOf(people[partner].born, assumptions.deathAges[partner]),
  );
  return {
    yearByPerson,
    lastDeathYear: Math.max(yearByPerson.first, yearByPerson.second),
  };
}
