import {
  eachPartner,
  partnerKeys,
  type PartnerKey,
  type PerPartner,
} from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario/scenario";

export interface RetirementDates {
  /**
   * Each person's retirement date, as its year: the first without career pay. null for someone already retired, whose
   * retirement date is before the balance date and isn't known.
   */
  yearByPerson: PerPartner<number | null>;
  /** Whether a projection year is the person's retirement date's year or later. */
  isRetiredIn: (partnerKey: PartnerKey, year: number) => boolean;
  /** Whether a projection year is in the household's retirement: the first retirement date's year or later. */
  hasRetirementStartedIn: (year: number) => boolean;
}

export function retirementDatesOf({ levers }: Scenario): RetirementDates {
  const yearByPerson = eachPartner(
    (partnerKey) => levers.people[partnerKey].plannedRetirementYear,
  );
  const isRetiredIn = (partnerKey: PartnerKey, year: number) => {
    const retirementYear = yearByPerson[partnerKey];
    return retirementYear === null || year >= retirementYear;
  };
  return {
    yearByPerson,
    isRetiredIn,
    hasRetirementStartedIn: (year) =>
      partnerKeys.some((partnerKey) => isRetiredIn(partnerKey, year)),
  };
}
