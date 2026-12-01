import type { Person } from "@/engine/householdProfile/householdProfile";

export const maxDeathAge = 120;

/** The death age that makes a person die in `year`: the age they reach that year. */
export const deathAgeToDieIn = ({ born }: Person, year: number) =>
  year - born.year;
