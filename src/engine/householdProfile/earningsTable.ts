import type { YearMonth } from "@/engine/dates";

/** What an earnings table says. */
export interface EarningsTableReading {
  /** Pensionable earnings by year. */
  earningsRecord: Map<number, number>;
  /** Each year with more than one row that can be read. The last row counts. */
  duplicateYears: number[];
  /** Each year with no row, between the earnings record's first year and its last year. */
  missingYears: number[];
  flaggedEarningsTableRows: FlaggedEarningsTableRow[];
}

/** A row the planner can't read, so it isn't in the earnings record. */
export interface FlaggedEarningsTableRow {
  /** The row's line in the table, from 1. */
  lineNumber: number;
  /** null when the row doesn't start with a year. */
  year: number | null;
  reason: FlaggedEarningsTableRowReason;
}

type FlaggedEarningsTableRowReason =
  | { kind: "unreadableYear" }
  /** Before CPP began, or after the balance date's year. */
  | { kind: "yearOutOfRange"; earliest: number; latest: number }
  | { kind: "unexpectedAmountCount"; expected: number; found: number }
  | { kind: "unreadableAmount" };

/**
 * Read the earnings table pasted from the Statement of Contributions, or typed as "year amount" lines. A line that
 * holds no row, such as a header, is ignored. The row for the balance date's year is ignored too, since that year's
 * earnings come from the person's pay.
 */
export function readEarningsTable(
  cppEarningsTable: string,
  balanceDate: YearMonth,
): EarningsTableReading {
  const earningsRecord = new Map<number, number>();
  const duplicateYears = new Set<number>();
  const flaggedEarningsTableRows: FlaggedEarningsTableRow[] = [];
  for (const [index, line] of cppEarningsTable.split(lineBreak).entries()) {
    const row = line.trim();
    // A row starts with its year. A row with a damaged year still starts with a digit or has a dollar amount.
    if (!/^\d|\$/.test(row)) continue;
    const lineNumber = index + 1;
    const [, yearText, cells = ""] = /^(\d{4})\b(.*)$/.exec(row) ?? [];
    if (yearText === undefined) {
      const reason = { kind: "unreadableYear" } as const;
      flaggedEarningsTableRows.push({ lineNumber, year: null, reason });
      continue;
    }
    const year = Number(yearText);
    if (year === balanceDate.year) continue;
    const earnings = readEarnings(year, cells.trim(), balanceDate);
    if (typeof earnings === "number") {
      if (earningsRecord.has(year)) duplicateYears.add(year);
      earningsRecord.set(year, earnings);
    } else
      flaggedEarningsTableRows.push({ lineNumber, year, reason: earnings });
  }
  return {
    earningsRecord,
    duplicateYears: [...duplicateYears],
    missingYears: yearsBetween([...earningsRecord.keys()]).filter(
      (year) =>
        !earningsRecord.has(year) &&
        !flaggedEarningsTableRows.some((row) => row.year === year),
    ),
    flaggedEarningsTableRows,
  };
}

/** The earnings in a row's cells, or why the planner can't read them. */
function readEarnings(
  year: number,
  cells: string,
  balanceDate: YearMonth,
): number | FlaggedEarningsTableRowReason {
  if (year < firstCppYear || year > balanceDate.year)
    return {
      kind: "yearOutOfRange",
      earliest: firstCppYear,
      latest: balanceDate.year,
    };
  if (typedAmountPattern.test(cells)) return dollarsIn(cells);
  // Beside its amounts, a row holds only code letters.
  if (/[^\s\p{L}]/u.test(cells.replace(statementAmountPattern, "")))
    return { kind: "unreadableAmount" };
  const amounts = (cells.match(statementAmountPattern) ?? []).map(dollarsIn);
  const portions = portionCount(year);
  // Each portion's contribution, their total, and each portion's earnings.
  const expected = 2 * portions + 1;
  if (amounts.length !== expected)
    return { kind: "unexpectedAmountCount", expected, found: amounts.length };
  // The first additional portion covers the same earnings as the base portion, and the second additional portion covers
  // earnings above the base portion's:
  // https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-enhancement.html
  const [base = 0, , secondAdditional = 0] = amounts.slice(-portions);
  return base + secondAdditional;
}

/** Every year between the earliest and the latest of these years. */
function yearsBetween(years: number[]) {
  const between: number[] = [];
  const latest = Math.max(...years);
  for (let year = Math.min(...years) + 1; year < latest; year++)
    between.push(year);
  return between;
}

/**
 * How many portions a year's earnings have. The base portion is alone before 2019, the first additional portion starts in
 * 2019, and the second additional portion starts in 2024:
 * https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-enhancement.html
 */
function portionCount(year: number) {
  if (year < 2019) return 1;
  return year < 2024 ? 2 : 3;
}

const dollarsIn = (amount: string) => Number(amount.replace(/[$,]/g, ""));

// Text copied from some apps breaks its lines with U+2028 or U+2029.
const lineBreak = /[\n\u2028\u2029]/;

// The statement's layout in November 2026, in My Service Canada Account:
// https://srv136.services.gc.ca/sc/msca-mdsc/portal-portail/pro/socv-vecc/socv/earnings-contributions?view
// The statement writes every amount with both a dollar sign and cents.
const statementAmountPattern = /\$(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}(?!\d)/g;
// A typed amount can't have both a dollar sign and cents. So a statement row that has lost all but one of its amounts,
// which could be a contribution, is never read as typed earnings.
const typedAmountPattern =
  /^(?!\$.*\.)\$?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?$/;

// The CRA's contribution rates and maximums start at 1966:
// https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
const firstCppYear = 1966;
