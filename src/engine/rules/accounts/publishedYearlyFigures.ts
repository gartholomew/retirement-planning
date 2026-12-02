/** The yearly figures of one kind, such as the RRSP dollar limits, for each tax year they're published for. */
export type PublishedYearlyFigures<T> = ReadonlyMap<number, T>;

export function lastPublishedTaxYearOf(
  publishedYearlyFigures: PublishedYearlyFigures<unknown>,
) {
  return Math.max(...publishedYearlyFigures.keys());
}

/** The yearly figure published for `year`. It throws for a year with none. */
export function publishedYearlyFigureIn<T>(
  publishedYearlyFigures: PublishedYearlyFigures<T>,
  year: number,
): T {
  const yearlyFigure = publishedYearlyFigures.get(year);
  if (yearlyFigure === undefined)
    throw new RangeError(`No yearly figure is published for ${String(year)}`);
  return yearlyFigure;
}

/** Each tax year's RRSP dollar limit: the money purchase limit for the year before. */
export const rrspDollarLimits: PublishedYearlyFigures<number> = new Map([
  // ITA s.146(1) "RRSP dollar limit", 2026 to 2028: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
  // From CRA's table: https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
  [2026, 33_810],
  [2027, 35_390],
  [2028, 36_390],
]);

/** Each tax year's RRIF factors, by the owner's age in whole years at the start of the year. */
export const rrifFactors: PublishedYearlyFigures<
  (ageAtStartOfYear: number) => number
> = new Map([[2026, prescribedRrifFactor]]);

// Income Tax Regulations s.7308(4), 2026: https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.%2C_c._945/section-7308.html
// CRA's chart shows the same RRIF factors: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/t4rsp-t4rif-information-returns/payments/chart-prescribed-factors.html
function prescribedRrifFactor(ageAtStartOfYear: number) {
  if (ageAtStartOfYear < 71) return 1 / (90 - ageAtStartOfYear);
  // The regulation's last RRIF factor is for 95 or older.
  const rrifFactor = prescribedRrifFactorsFrom71.get(
    Math.min(ageAtStartOfYear, 95),
  );
  if (rrifFactor === undefined)
    throw new RangeError(
      `No RRIF factor is prescribed for age ${String(ageAtStartOfYear)}`,
    );
  return rrifFactor;
}

const prescribedRrifFactorsFrom71 = new Map([
  [71, 0.0528],
  [72, 0.054],
  [73, 0.0553],
  [74, 0.0567],
  [75, 0.0582],
  [76, 0.0598],
  [77, 0.0617],
  [78, 0.0636],
  [79, 0.0658],
  [80, 0.0682],
  [81, 0.0708],
  [82, 0.0738],
  [83, 0.0771],
  [84, 0.0808],
  [85, 0.0851],
  [86, 0.0899],
  [87, 0.0955],
  [88, 0.1021],
  [89, 0.1099],
  [90, 0.1192],
  [91, 0.1306],
  [92, 0.1449],
  [93, 0.1634],
  [94, 0.1879],
  [95, 0.2],
]);
