/** Dollars of a person's contribution room in their RRSP and in their TFSA. */
export interface ContributionRoomByAccount {
  rrsp: number;
  tfsa: number;
}

// ITA s.146(1) "RRSP deduction limit", 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
/**
 * What 1 January adds to a person's RRSP contribution room: 18% of their earned income the year before, up to the
 * year's RRSP dollar limit.
 */
export const rrspContributionRoomFromEarnedIncome = (
  earnedIncomeYearBefore: number,
  rrspDollarLimit: number,
) => Math.min(0.18 * earnedIncomeYearBefore, rrspDollarLimit);
