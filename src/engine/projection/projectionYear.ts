import {
  openingYearOf,
  type Assumptions,
  type YearMonth,
} from "@/engine/schema";

export interface ProjectionYear {
  year: number;
  /** This year's prices as a multiple of the balance date's year's. Dividing an amount by it gives today's dollars. */
  priceIndex: number;
  /** A yearly amount as it was in the balance date's year, risen with prices or wages, for this year's months. */
  amount(yearly: number, risesWith: "prices" | "wages"): number;
  growth: Growth;
}

/** What a dollar invested at the start of a projection year grows to by its end, and by halfway through it. */
export interface Growth {
  year: number;
  toMidYear: number;
}

/** Every year of a projection, from the opening year to the year of the last death. */
export function projectionYears(
  balanceDate: YearMonth,
  assumptions: Assumptions,
  lastDeathYear: number,
): ProjectionYear[] {
  const years: ProjectionYear[] = [];
  for (let year = openingYearOf(balanceDate); year <= lastDeathYear; year++)
    years.push(projectionYear(balanceDate, assumptions, year));
  return years;
}

function projectionYear(
  balanceDate: YearMonth,
  { inflation, wageGrowth, investmentReturn }: Assumptions,
  year: number,
): ProjectionYear {
  // The opening year runs from the end of the balance date's month to 31 December.
  const months = year === balanceDate.year ? 12 - balanceDate.month : 12;
  const yearsSinceBalanceDateYear = year - balanceDate.year;
  const risen = {
    prices: (1 + inflation) ** yearsSinceBalanceDateYear,
    wages: (1 + wageGrowth) ** yearsSinceBalanceDateYear,
  };
  return {
    year,
    priceIndex: risen.prices,
    amount: (yearly, risesWith) => (yearly * risen[risesWith] * months) / 12,
    // The investment return compounds over the year's months.
    growth: {
      year: (1 + investmentReturn) ** (months / 12),
      toMidYear: (1 + investmentReturn) ** (months / 24),
    },
  };
}
