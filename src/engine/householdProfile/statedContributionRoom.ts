import type { YearMonth } from "@/engine/dates";

/**
 * Whether the RRSP contribution room the CRA shows in this month is taken as including what 1 January of the same year
 * added. The CRA includes it only once it has assessed the tax return of the year before, so in January and February it's
 * taken as missing. From March to June the CRA may not have assessed the return yet, and taking the addition as included
 * then leaves the contribution room too low.
 */
export const doesStatedRrspContributionRoomIncludeYearOf = ({
  month,
}: YearMonth) => month >= march;

/** As a `YearMonth` numbers it. */
const march = 3;
