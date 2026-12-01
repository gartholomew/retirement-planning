import type { YearMonth } from "@/engine/dates";

export const maxDeathAge = 120;

/** The year a person dies: they die on 31 December of the year they reach their death age. */
export const deathYearOf = (born: YearMonth, deathAge: number) =>
  born.year + deathAge;

/** The death age that makes a person die in `year`: the age they reach that year. */
export const deathAgeToDieIn = (born: YearMonth, year: number) =>
  year - born.year;
