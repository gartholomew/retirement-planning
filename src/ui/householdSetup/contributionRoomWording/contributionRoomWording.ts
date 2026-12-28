import { rrspDeadlineIn, type YearMonth } from "@/engine";

/** How an account's fields ask for its contribution room and the contributions the CRA hasn't subtracted from it yet. */
export interface ContributionRoomWording {
  statedContributionRoomLabel: string;
  statedContributionRoomHelp?: string;
  uncountedContributionsLabel: string;
  uncountedContributionsHelp?: string;
}

/**
 * How to ask in this month for the RRSP contribution room CRA My Account shows. The CRA works out a year's contribution
 * room when it assesses the tax return for the year before, which already counts the contributions up to that year's RRSP
 * deadline.
 */
export function rrspContributionRoomWording({
  year,
  month,
}: YearMonth): ContributionRoomWording {
  const notTheDeductionLimit = "Not the deduction limit.";
  // Tax returns are due by June 15 at the latest, for the self-employed, and the CRA aims to assess one filed online
  // within 2 weeks. So from March to June, the CRA may still show the year before's contribution room.
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals.html
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/refunds.html
  if (month >= march && month <= june)
    return {
      statedContributionRoomLabel: "RRSP contribution room",
      statedContributionRoomHelp: notTheDeductionLimit,
      uncountedContributionsLabel:
        "Contributed since the latest assessed tax return",
      uncountedContributionsHelp:
        "RRSP contributions that weren't on that return.",
    };
  const latestAssessedRoomYear = month < march ? year - 1 : year;
  return {
    statedContributionRoomLabel: `RRSP contribution room for ${String(latestAssessedRoomYear)}`,
    statedContributionRoomHelp: notTheDeductionLimit,
    uncountedContributionsLabel: `Contributed after ${dayInWords.format(rrspDeadlineIn(latestAssessedRoomYear))}`,
  };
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
    statedContributionRoomLabel: `${String(year)} TFSA contribution room`,
    uncountedContributionsLabel: `Contributed since ${dayInWords.format(new Date(firstUncountedYear, 0, 1))}`,
  };
}

/** As a `YearMonth` numbers them. */
const march = 3;
const april = 4;
const june = 6;

/** Writes a date in full, such as "March 2, 2026". */
const dayInWords = new Intl.DateTimeFormat("en-CA", { dateStyle: "long" });
