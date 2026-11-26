import {
  eachPartner,
  type Person,
  type PerPartner,
  type Scenario,
  type YearMonth,
} from "@/engine/schema";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** Each person's retirement date, as its year: the first year without career pay. */
export function retirementDatesOf(
  balanceDate: YearMonth,
  { people }: Scenario,
): PerPartner<number> {
  // Someone already retired has no planned retirement year: their career pay ended before the balance date.
  return eachPartner(
    (partner) => people[partner].plannedRetirementYear ?? balanceDate.year,
  );
}

export const firstRetirementDate = (retirementDates: PerPartner<number>) =>
  Math.min(retirementDates.first, retirementDates.second);

/** A person's career pay, which rises with wages until their retirement date. */
export function careerPay(
  { pay }: Person,
  retirementDate: number,
  thisYear: ProjectionYear,
): number {
  if (thisYear.year >= retirementDate) return 0;
  return thisYear.amount(pay, "wages");
}
