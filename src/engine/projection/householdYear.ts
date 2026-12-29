import {
  eachPartner,
  type HouseholdProfile,
  type PerPartner,
} from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario";
import {
  investmentsYear,
  type AccountYears,
  type Investments,
} from "@/engine/projection/investments";
import { careerPay } from "@/engine/projection/person";
import type { ProjectionYear } from "@/engine/projection/projectionYear";
import { householdSpending } from "@/engine/projection/spending";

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
  /** Career pay. */
  pay: number;
  /** Part of their RRIF's withdrawals. $0 until the year after the RRIF conversion. */
  rrifMinimum: number;
}

/**
 * Projects the household's money through a projection year: the household year, and the investments at the year's
 * end.
 */
export function projectYear(
  profile: HouseholdProfile,
  scenario: Scenario,
  projectionYear: ProjectionYear,
  investments: Investments,
): { householdYear: HouseholdYear; endInvestments: Investments } {
  // TODO(https://github.com/gartholomew/retirement-planning/issues/77): shortcut: treats both people as alive until
  // the last death, so whoever dies first keeps any career pay they'd have had, and survivor spending is ignored; end a
  // person's pay at their death, and use survivor spending after the first death.
  const cashIncome = eachPartner((partnerKey) => ({
    pay: careerPay(profile, partnerKey, projectionYear),
  }));
  const spending = householdSpending(profile, scenario, projectionYear);
  // TODO(https://github.com/gartholomew/retirement-planning/issues/74): shortcut: counts no CPP, so each person's
  // earnings record and CPP start age are ignored; add each person's CPP pension to their cash income.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/76): shortcut: counts no OAS, so each person's years
  // lived outside Canada and OAS start age are ignored; add each person's OAS to their cash income.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: counts no mortgage payments, so the
  // mortgage and its renewal rate are ignored; add the year's payments to the costs.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/80): shortcut: counts no prepayments, so they and
  // the prepayment privilege are ignored; add the year's prepayment to the costs, up to what the privilege allows that
  // year.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: counts no equity payout, so the
  // scenario's payout and the employer shares' purchase year are ignored; add the payout, in its year, to the cash income
  // of the person who holds the shares.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/82): shortcut: counts no part-time pay, whether
  // after a retirement date or for someone already retired; add each person's part-time pay to their cash income.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/83): shortcut: counts no one-time costs, so the
  // scenario's one-time costs are ignored; add each one to the costs in its year.
  const { rrifMinimum, accountYears, shortfallLeft, endInvestments } =
    investmentsYear(
      investments,
      { cashIncome, costs: { spending } },
      projectionYear,
    );
  const householdYear = {
    year: projectionYear.year,
    priceIndex: projectionYear.priceIndex,
    people: eachPartner((partnerKey) => ({
      pay: cashIncome[partnerKey].pay,
      rrifMinimum: rrifMinimum[partnerKey],
      ...accountYears[partnerKey],
    })),
    spending,
    shortfallLeft,
  };
  return { householdYear, endInvestments };
}
