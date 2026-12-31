import { eachPartner, type PerPartner } from "@/engine/householdProfile";
import { householdTax } from "@/engine/projection/householdTax";
import {
  projectInvestments,
  type Investments,
  type PersonAccountYears,
} from "@/engine/projection/investments";
import type { ScenarioYear } from "@/engine/projection/scenarioYear";

/**
 * What the household's money does in a year, in future dollars: each person's pay, payroll deductions, RRIF minimum
 * and accounts, the household's spending, and the shortfall left.
 */
export interface ProjectionYear extends Pick<
  ScenarioYear,
  "year" | "priceIndex"
> {
  people: PerPartner<PersonYear>;
  /** The household's living spending: spending while working, or retirement spending. */
  spending: number;
  /** The part of the year's shortfall the investments couldn't pay. */
  shortfallLeft: number;
}

/** A person's pay, payroll deductions, RRIF minimum and accounts in a projection year. */
export interface PersonYear extends PersonAccountYears {
  pay: number;
  payrollDeductions: number;
  /** Part of their RRIF's withdrawals. $0 until the year after the RRIF conversion. */
  rrifMinimum: number;
}

/** Projects a year of the household's money: the projection year, and the investments at the year's end. */
export function projectYear(
  scenarioYear: ScenarioYear,
  investments: Investments,
): { projectionYear: ProjectionYear; endInvestments: Investments } {
  const { year, priceIndex, cashIncome, costs } = scenarioYear;
  const payrollDeductions = householdTax(scenarioYear);
  const { rrifMinimum, accountYears, shortfallLeft, endInvestments } =
    projectInvestments(
      investments,
      scenarioYear,
      payrollDeductions.partnerA + payrollDeductions.partnerB,
    );
  const projectionYear = {
    year,
    priceIndex,
    people: eachPartner((partnerKey) => ({
      pay: cashIncome[partnerKey].pay,
      payrollDeductions: payrollDeductions[partnerKey],
      rrifMinimum: rrifMinimum[partnerKey],
      ...accountYears[partnerKey],
    })),
    spending: costs.spending,
    shortfallLeft,
  };
  return { projectionYear, endInvestments };
}
