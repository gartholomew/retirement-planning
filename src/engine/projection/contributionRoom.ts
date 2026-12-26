/** Dollars of a person's RRSP room and of their TFSA room. */
export interface RoomByAccount {
  rrsp: number;
  tfsa: number;
}

// ITA s.146(1) "RRSP deduction limit", 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
/**
 * What 1 January adds to a person's RRSP room: 18% of their earned income the year before, up to the year's
 * RRSP dollar limit.
 */
export const rrspRoomFromEarnedIncome = (
  earnedIncomeYearBefore: number,
  rrspDollarLimit: number,
) => Math.min(0.18 * earnedIncomeYearBefore, rrspDollarLimit);
