import type { PersonYear, ProjectionYear } from "@/engine";

/** Makes a function that adds up both people's amounts in a projection year. */
export const householdTotal =
  (amount: (personYear: PersonYear) => number) =>
  ({ people }: ProjectionYear) =>
    amount(people.partnerA) + amount(people.partnerB);
