import {
  monthAfterBirthday,
  monthsSinceYearZero,
  type YearMonth,
} from "@/engine/dates";
import type { CppFigures, RuleBook } from "@/engine/ruleBook";

// CPP Act s.46(1), 2026: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-46.html
/** The CPP retirement pension an earnings record gives, for a pension that starts in `start` at the factor for `startAge`. */
export function cppRetirementPension({
  born,
  earningsRecord,
  start,
  startAge,
  ruleBook,
}: {
  born: YearMonth;
  /** Pensionable earnings by year. A year it leaves out counts as zero. */
  earningsRecord: ReadonlyMap<number, number>;
  start: YearMonth;
  /** From 60 to 70. */
  startAge: number;
  ruleBook: RuleBook;
}): CppRetirementPension {
  const period = contributoryPeriodOf(born, start);
  const earningsByMonth = monthlyEarningsIn(
    period,
    earningsRecord,
    start,
    ruleBook,
  );
  const baseMonthCount = baseMonthCountOf(period, born);
  const pensionPart = (rate: number, averageEarnings: number) =>
    roundToCent(rate * averageEarnings * startAgeFactorAt(startAge));
  return {
    base: pensionPart(
      0.25,
      averageOfHighest(
        baseMonthCount,
        earningsByMonth.map((monthEarnings) => monthEarnings.base),
      ),
    ),
    firstAdditional: pensionPart(
      0.0833,
      averageOfHighest(
        additionalMonthCount,
        earningsByMonth.map((monthEarnings) => monthEarnings.firstAdditional),
      ),
    ),
    secondAdditional: pensionPart(
      0.3333,
      averageOfHighest(
        additionalMonthCount,
        earningsByMonth.map((monthEarnings) => monthEarnings.secondAdditional),
      ),
    ),
  };
}

/** A CPP retirement pension's three parts, each in dollars a month. */
interface CppRetirementPension {
  /** From earnings up to the YMPE in every year. */
  base: number;
  /** From the same earnings, from 2019 on. */
  firstAdditional: number;
  /** From earnings between the YMPE and the YAMPE, from 2024 on. */
  secondAdditional: number;
}

/** A span of months, each as months since year zero. */
interface MonthSpan {
  first: number;
  /** The month after the last one. */
  end: number;
}

/** One month's earnings that each part counts, revalued to the start year. */
interface MonthlyEarnings {
  base: number;
  firstAdditional: number;
  secondAdditional: number;
}

// CPP Act s.49, 2026: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-49.html
/**
 * From the month after the 18th birthday or January 1966, whichever is later, to the month before the start or the month of
 * the 70th birthday, whichever is earlier.
 */
const contributoryPeriodOf = (
  born: YearMonth,
  start: YearMonth,
): MonthSpan => ({
  first: Math.max(
    monthReaching(18, born),
    monthsSinceYearZero({ year: 1966, month: 1 }),
  ),
  end: Math.min(monthsSinceYearZero(start), monthReaching(70, born)),
});

// CPP Act s.2(2): a person reaches an age at the start of the month after their birthday.
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-2.html
const monthReaching = (age: number, born: YearMonth) =>
  monthsSinceYearZero(monthAfterBirthday(age, born));

/** Each month's earnings in the contributory period. */
function monthlyEarningsIn(
  period: MonthSpan,
  earningsRecord: ReadonlyMap<number, number>,
  start: YearMonth,
  ruleBook: RuleBook,
) {
  const mpea = ruleBook.mpeaIn(start.year);
  const earningsByMonth: MonthlyEarnings[] = [];
  for (
    let year = Math.floor(period.first / 12);
    year * 12 < period.end;
    year++
  ) {
    const monthCount =
      Math.min(period.end, (year + 1) * 12) - Math.max(period.first, year * 12);
    const monthEarnings = monthlyEarningsOf({
      yearEarnings: earningsRecord.get(year) ?? 0,
      monthCount,
      mpea,
      cppFigures: ruleBook.cppFiguresIn(year),
    });
    earningsByMonth.push(
      ...Array.from({ length: monthCount }, () => monthEarnings),
    );
  }
  return earningsByMonth;
}

// CPP Act s.51, s.52, s.53, s.53.1 and s.53.2, 2026:
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-51.html
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-52.html
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-53.html
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-53.1.html
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-53.2.html
/** The earnings of each of a year's `monthCount` months in the contributory period. The year's figures scale to those months. */
function monthlyEarningsOf({
  yearEarnings,
  monthCount,
  mpea,
  cppFigures: { ympe, yampe, basicExemption, firstAdditionalPartPhaseInRate },
}: {
  yearEarnings: number;
  monthCount: number;
  mpea: number;
  cppFigures: CppFigures;
}): MonthlyEarnings {
  const shareOfYear = monthCount / 12;
  const countedEarnings =
    yearEarnings > basicExemption * shareOfYear ? yearEarnings : 0;
  const earningsUpToYmpe = Math.min(countedEarnings, ympe * shareOfYear);
  const earningsUpToYampe = Math.min(countedEarnings, yampe * shareOfYear);
  const revaluedMonthlyEarningsOf = (earnings: number) =>
    (earnings / monthCount) * (mpea / ympe);
  return {
    base: revaluedMonthlyEarningsOf(earningsUpToYmpe),
    firstAdditional:
      revaluedMonthlyEarningsOf(earningsUpToYmpe) *
      firstAdditionalPartPhaseInRate,
    secondAdditional: revaluedMonthlyEarningsOf(
      earningsUpToYampe - earningsUpToYmpe,
    ),
  };
}

// CPP Act s.48, 2026: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-48.html
/**
 * How many months the base part averages: those left after the over-65 drop-out, one month for each month after 65, and
 * then the general drop-out of 17%. Neither leaves fewer than 120, the fewest a pension averages.
 */
function baseMonthCountOf({ first, end }: MonthSpan, born: YearMonth) {
  const fewestMonths = 120;
  const monthsAfter65 = Math.max(0, end - monthReaching(65, born));
  const monthsAfterOver65DropOut = Math.max(
    fewestMonths,
    end - first - monthsAfter65,
  );
  // A part month of the general drop-out counts as a whole one.
  return Math.max(
    fewestMonths,
    monthsAfterOver65DropOut - Math.ceil((monthsAfterOver65DropOut * 17) / 100),
  );
}

// CPP Act s.48.1 and s.48.2, 2026: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-48.1.html
// https://laws-lois.justice.gc.ca/eng/acts/C-8/section-48.2.html
/** How many months each additional part averages, however few have earnings. */
const additionalMonthCount = 480;

/** The average of the highest `monthCount` months. When there are fewer, the missing ones count as zero. */
const averageOfHighest = (monthCount: number, monthlyEarnings: number[]) =>
  monthlyEarnings
    .toSorted((a, b) => b - a)
    .slice(0, monthCount)
    .reduce((total, earnings) => total + earnings, 0) / monthCount;

// CPP Regulations s.78.3 and s.78.4, 2016 on: https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.%2C_c._385/section-78.3.html
// https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.%2C_c._385/section-78.4.html
/** What starting CPP at `startAge` multiplies the pension by: 0.6% less for each month before 65, or 0.7% more after. */
function startAgeFactorAt(startAge: number) {
  const monthsAfter65 = (startAge - 65) * 12;
  return 1 + monthsAfter65 * (monthsAfter65 < 0 ? 0.006 : 0.007);
}

/** Service Canada's published maximum pension is only reached with each part rounded to the cent. */
const roundToCent = (amount: number) => Math.round(amount * 100) / 100;
