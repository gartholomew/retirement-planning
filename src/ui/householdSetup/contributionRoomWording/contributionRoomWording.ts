import {
  doesStatedRrspContributionRoomIncludeYearOf,
  rrspDeadlineIn,
  type YearMonth,
} from "@/engine";

/** How an account's fields ask for its contribution room and the contributions the CRA hasn't subtracted from it yet. */
export interface ContributionRoomWording {
  statedContributionRoomLabel: string;
  statedContributionRoomHelp?: string;
  uncountedContributionsLabel: string;
}

/**
 * How to ask in this month for the RRSP contribution room CRA My Account shows. The CRA works it out when it assesses a
 * tax return: 2026's comes from the 2025 return, which counts the contributions up to 2026's RRSP deadline.
 */
export function rrspContributionRoomWording(
  balanceDate: YearMonth,
): ContributionRoomWording {
  const { year, month } = balanceDate;
  const statedContributionRoomHelp =
    "Use the contribution room, not the deduction limit.";
  if (!doesStatedRrspContributionRoomIncludeYearOf(balanceDate))
    return {
      ...datedRrspLabels(year - 1),
      statedContributionRoomHelp: `${statedContributionRoomHelp} The planner adds ${String(year)}'s contribution room from ${String(year - 1)}'s pay.`,
    };
  // From March to June, the CRA may or may not have assessed the latest return, so the wording holds either way. By July
  // it has assessed most: a return is due by April 30, or June 15 for the self-employed and their partners, and the CRA
  // aims to assess one filed online within 2 weeks. Someone who files later can still see the year before's in July.
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals.html
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/refunds.html
  //
  // Left out: ITA s.146(1) "RRSP deduction limit", 2026, adds 18% of the year before's pay on January 1, up to the
  // RRSP dollar limit, $33,810 for 2026. Until the CRA assesses the latest return, it shows the contribution room without
  // that amount. From March, the planner can't tell whether the CRA has, so it doesn't add the amount. RRSP contribution
  // room can then be too low, by at most that limit, for someone who earned pay the year before.
  // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
  if (month <= june)
    return {
      statedContributionRoomLabel: "RRSP contribution room",
      statedContributionRoomHelp,
      uncountedContributionsLabel:
        "Contributions not on the latest assessed tax return",
    };
  return { ...datedRrspLabels(year), statedContributionRoomHelp };
}

/**
 * How to ask in this month for the TFSA contribution room CRA My Account shows. It's as of January 1, so it counts none
 * of the year's contributions.
 */
export function tfsaContributionRoomWording({
  year,
  month,
}: YearMonth): ContributionRoomWording {
  // The CRA can take until April to count the contributions of the year before. If it's done sooner, they're subtracted
  // twice, which makes the contribution room left too low and never too high.
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account/contributing/calculate-room.html
  const firstUncountedYear = month <= april ? year - 1 : year;
  return {
    statedContributionRoomLabel: `TFSA contribution room for ${String(year)}`,
    uncountedContributionsLabel: `Contributed since ${fullDate.format(new Date(firstUncountedYear, 0, 1))}`,
  };
}

/** The RRSP labels for a year's stated contribution room, and for contributions after that year's RRSP deadline. */
const datedRrspLabels = (contributionRoomYear: number) => ({
  statedContributionRoomLabel: `RRSP contribution room for ${String(contributionRoomYear)}`,
  uncountedContributionsLabel: `Contributed after ${fullDate.format(rrspDeadlineIn(contributionRoomYear))}`,
});

/** As a `YearMonth` numbers them. */
const april = 4;
const june = 6;

/** Writes a date in full, such as "March 2, 2026". */
const fullDate = new Intl.DateTimeFormat("en-CA", { dateStyle: "long" });
