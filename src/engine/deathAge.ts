import type { YearMonth } from "@/engine/dates";

export const maxDeathAge = 120;

/** A person dies on 31 December of the year they reach their death age. */
export const deathYearOf = (born: YearMonth, deathAge: number) =>
  born.year + deathAge;
