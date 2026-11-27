import type {
  HouseholdProfile,
  Person,
} from "@/engine/schema/householdProfile";
import { eachPartner, type PerPartner } from "@/engine/schema/partners";
import type { Scenario } from "@/engine/schema/scenario";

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

export const maxDeathAge = 120;

/** The death age that makes a person die in `year`: the age they reach that year. */
export const deathAgeToDieIn = ({ born }: Person, year: number) =>
  year - born.year;
