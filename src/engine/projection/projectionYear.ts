import { eachPartner, type PerPartner } from "@/engine/householdProfile";
import {
  householdTax,
  totalTaxAndPayrollDeductions,
  type PersonTaxAmounts,
} from "@/engine/projection/householdTax";
import {
  projectInvestments,
  type Investments,
  type PersonAccountYears,
} from "@/engine/projection/investments";
import type { ScenarioYear } from "@/engine/projection/scenarioYear";

/** What the household's money does in a year, in future dollars. */
export interface ProjectionYear extends Pick<
  ScenarioYear,
  "year" | "months" | "priceIndex"
> {
  people: PerPartner<PersonYear>;
  /** The household's living spending: spending while working, or retirement spending. */
  spending: number;
  /** The part of the year's shortfall the investments couldn't pay. */
  shortfallLeft: number;
}

/** A person's part of a projection year. */
export interface PersonYear extends PersonTaxAmounts, PersonAccountYears {
  pay: number;
  /** Part of their RRIF's withdrawals. $0 until the year after the RRIF conversion. */
  rrifMinimum: number;
}

/** Projects a year of the household's money: the projection year, and the investments at the year's end. */
export function projectYear(
  scenarioYear: ScenarioYear,
  investments: Investments,
): { projectionYear: ProjectionYear; endInvestments: Investments } {
  const { year, months, priceIndex, cashIncome, costs } = scenarioYear;
  const taxAmountsByPerson = householdTax(scenarioYear, investments);
  const { rrifMinimum, accountYears, shortfallLeft, endInvestments } =
    projectInvestments(
      investments,
      scenarioYear,
      totalTaxAndPayrollDeductions(taxAmountsByPerson),
    );
  const projectionYear = {
    year,
    months,
    priceIndex,
    people: eachPartner((partnerKey) => ({
      pay: cashIncome[partnerKey].pay,
      ...taxAmountsByPerson[partnerKey],
      rrifMinimum: rrifMinimum[partnerKey],
      ...accountYears[partnerKey],
    })),
    spending: costs.spending,
    shortfallLeft,
  };
  return { projectionYear, endInvestments };
}
