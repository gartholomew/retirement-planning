import {
  doesStatedRrspContributionRoomIncludeJanuaryAdditionIn,
  rrspDeadlineIn,
  type PersonDraft,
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
  { isRetired }: Pick<PersonDraft, "isRetired">,
): ContributionRoomWording {
  const { year, month } = balanceDate;
  const statedContributionRoomHelp =
    "Use the contribution room, not the deduction limit.";
  if (!doesStatedRrspContributionRoomIncludeJanuaryAdditionIn(balanceDate))
    return {
      ...datedRrspLabels(year - 1),
      // TODO(https://github.com/gartholomew/retirement-planning/issues/82): shortcut: says nothing of the addition to
      // someone already retired, since the planner counts no pay for them; say it once part-time pay is counted.
      statedContributionRoomHelp: isRetired
        ? statedContributionRoomHelp
        : `${statedContributionRoomHelp} The planner adds ${String(year)}'s contribution room from ${String(year - 1)}'s pay.`,
    };
  // From March to June, the CRA may or may not have assessed the latest return, so the wording holds either way. By July
  // it has assessed most: a return is due by April 30, or June 15 for the self-employed and their partners, and the CRA
  // aims to assess one filed online within 2 weeks. Someone who files later can still see the year before's in July.
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals.html
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/refunds.html
  // Until the CRA assesses the return, it shows the contribution room without what January 1 added. The planner can't tell
  // whether the CRA has, so it doesn't add that amount, and RRSP contribution room can be too low.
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
