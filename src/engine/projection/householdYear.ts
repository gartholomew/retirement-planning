import {
  eachPartner,
  type HouseholdProfile,
  type PerPartner,
} from "@/engine/householdProfile";
import type { Scenario } from "@/engine/scenario";
import {
  investmentsYear,
  rrifMinimumsOf,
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
  const pay = eachPartner((partnerKey) =>
    careerPay(profile, partnerKey, projectionYear),
  );
  const spending = householdSpending(profile, scenario, projectionYear);
  // TODO(https://github.com/gartholomew/retirement-planning/issues/74): shortcut: counts no CPP, so each person's
  // earnings record and CPP start age are ignored; add each person's CPP pension.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/76): shortcut: counts no OAS, so each person's years
  // lived outside Canada and OAS start age are ignored; add each person's OAS.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: counts no mortgage payments, so the
  // mortgage and its renewal rate are ignored; subtract the year's payments.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/80): shortcut: counts no prepayments, so they and
  // the prepayment privilege are ignored; subtract the year's prepayment, up to what the privilege allows that year.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: counts no equity payout, so the
  // scenario's payout and the employer shares' purchase year are ignored; add the payout in its year.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/82): shortcut: counts no part-time pay, whether
  // after a retirement date or for someone already retired; add each person's part-time pay.
  // TODO(https://github.com/gartholomew/retirement-planning/issues/83): shortcut: counts no one-time costs, so the
  // scenario's costs are ignored; subtract each cost in its year.
  const rrifMinimum = rrifMinimumsOf(investments, projectionYear);
  const income = eachPartner(
    (partnerKey) => pay[partnerKey] + rrifMinimum[partnerKey],
  );
  const netCash = income.partnerA + income.partnerB - spending;
  const { accountYears, shortfallLeft, endInvestments } = investmentsYear(
    investments,
    { earnedIncome: pay, income, rrifMinimum, netCash },
    projectionYear,
  );
  const householdYear = {
    year: projectionYear.year,
    priceIndex: projectionYear.priceIndex,
    people: eachPartner((partnerKey) => ({
      pay: pay[partnerKey],
      rrifMinimum: rrifMinimum[partnerKey],
      ...accountYears[partnerKey],
    })),
    spending,
    shortfallLeft,
  };
  return { householdYear, endInvestments };
}
