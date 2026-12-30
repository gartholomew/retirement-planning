import { eachPartner, type PerPartner } from "@/engine/householdProfile";
import {
  projectInvestments,
  type AccountYears,
  type Investments,
} from "@/engine/projection/investments";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** The household's pay, RRIF minimums, spending and accounts in a projection year, in future dollars. */
export interface HouseholdYear extends Pick<
  ProjectionYear,
  "year" | "priceIndex"
> {
  people: PerPartner<PersonYear>;
  /** The household's living spending: spending while working, or retirement spending. */
  spending: number;
  /** The part of the year's shortfall the investments couldn't pay. */
  shortfallLeft: number;
}

/** A person's pay, RRIF minimum and accounts in a projection year. */
export interface PersonYear extends AccountYears {
  pay: number;
  /** Part of their RRIF's withdrawals. $0 until the year after the RRIF conversion. */
  rrifMinimum: number;
}

/**
 * Projects the household's money through a projection year: the household year, and the investments at the year's
 * end.
 */
export function projectYear(
  projectionYear: ProjectionYear,
  investments: Investments,
): { householdYear: HouseholdYear; endInvestments: Investments } {
  const { year, priceIndex, cashIncome, costs } = projectionYear;
  const { rrifMinimum, accountYears, shortfallLeft, endInvestments } =
    projectInvestments(investments, projectionYear);
  const householdYear = {
    year,
    priceIndex,
    people: eachPartner((partnerKey) => ({
      pay: cashIncome[partnerKey].pay,
      rrifMinimum: rrifMinimum[partnerKey],
      ...accountYears[partnerKey],
    })),
    spending: costs.spending,
    shortfallLeft,
  };
  return { householdYear, endInvestments };
}
