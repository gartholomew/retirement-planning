import { deathYearOf } from "@/engine/deathAge";
import {
  eachPartner,
  type HouseholdProfile,
  type PerPartner,
} from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario/scenario";

export interface Deaths {
  yearByPerson: PerPartner<number>;
  /** The year of the last death, whoever's it is. */
  lastDeathYear: number;
}

export function deathsOf(
  { people }: HouseholdProfile,
  { assumptions }: Scenario,
): Deaths {
  const yearByPerson = eachPartner((partnerKey) =>
    deathYearOf(people[partnerKey].born, assumptions.deathAges[partnerKey]),
  );
  return {
    yearByPerson,
    lastDeathYear: Math.max(yearByPerson.partnerA, yearByPerson.partnerB),
  };
}
