import type { YearMonth } from "@/engine/dates";

// Left out: ITA s.146(1) "RRSP deduction limit", 2026, adds 18% of the year before's pay on 1 January, up to the RRSP
// dollar limit, $33,810 for 2026. From March the planner takes the stated contribution room as including that amount,
// though the CRA shows it only once it has assessed the tax return of the year before. For someone who earned pay the
// year before and whose return isn't assessed yet, RRSP contribution room is then too low, by at most that limit.
// https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
/**
 * Whether the RRSP contribution room the CRA shows in this month is taken as including what 1 January of the same year
 * added.
 */
export const doesStatedRrspContributionRoomIncludeJanuaryAdditionIn = ({
  month,
}: YearMonth) => month >= march;

/** As a `YearMonth` numbers it. */
const march = 3;
