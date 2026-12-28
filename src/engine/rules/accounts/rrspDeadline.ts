/** The last day in a year to contribute to an RRSP for the tax return of the year before. */
export function rrspDeadlineIn(year: number): Date {
  // ITA s.146(5)(a), 2026: 60 days after the end of the year before.
  // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
  const day60 = new Date(year, 0, 60);
  // From a Saturday or a Sunday, CRA moves it to the next business day, 2026. That's always the Monday, since no holiday
  // falls from March 1 to 3.
  // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/financial-slips-summaries/rrsp-contribution-receipt-return/contribution-year.html
  const daysMovedPastWeekend =
    { [saturday]: 2, [sunday]: 1 }[day60.getDay()] ?? 0;
  return new Date(year, 0, 60 + daysMovedPastWeekend);
}

/** As `Date.getDay` numbers the days of the week. */
const saturday = 6;
const sunday = 0;
