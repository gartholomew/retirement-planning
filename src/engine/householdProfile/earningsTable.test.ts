import { describe, expect, test } from "vitest";
import { readEarningsTable } from "@/engine/householdProfile";

const balanceDate = { year: 2026, month: 9 };

describe("a statement row's earnings", () => {
  test("before 2019 are the last of its 3 dollar amounts", () => {
    const { earningsRecord } = readEarningsTable(
      "2018\t$1,500.00\t$1,500.00\t$33,000.00",
      balanceDate,
    );
    expect(earningsRecord).toEqual(new Map([[2018, 33_000]]));
  });

  // The first additional portion covers the same range of earnings as the base portion, and the second additional portion
  // covers earnings above that range:
  // https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-enhancement.html
  test("from 2019 to 2023 are the base portion of its last 2 dollar amounts, which cover the same earnings", () => {
    const { earningsRecord } = readEarningsTable(
      [
        "2019\t$1,800.00\t$55.00\t$1,855.00\t$40,000.00\t$40,000.00",
        "2023\t$2,200.00\t$450.00\t$2,650.00\t$49,000.00\t$49,000.00",
      ].join("\n"),
      balanceDate,
    );
    expect(earningsRecord).toEqual(
      new Map([
        [2019, 40_000],
        [2023, 49_000],
      ]),
    );
  });

  test("from 2024 are the base portion plus the second additional portion, the last of its 7 dollar amounts", () => {
    const { earningsRecord } = readEarningsTable(
      "2024\t$3,200.00\t$650.00\t$160.00\t$4,010.00\t$68,500.00\t$68,500.00\t$4,000.00",
      balanceDate,
    );
    expect(earningsRecord).toEqual(new Map([[2024, 72_500]]));
  });
});

describe('a typed "year amount" line', () => {
  test.each(["2024 72500", "2024 72,500", "2024 $72,500", "2024\t72500.00"])(
    "gives the year's earnings: %s",
    (line) => {
      expect(readEarningsTable(line, balanceDate)).toMatchObject({
        earningsRecord: new Map([[2024, 72_500]]),
        flaggedEarningsTableRows: [],
      });
    },
  );
});

describe("a flagged earnings table row", () => {
  test.each([
    // A statement's row, with more or fewer dollar amounts than the statement has for that year.
    ["2018 $1,500.00 $33,000.00", 3, 2],
    ["2018 $1,500.00 $0.00 $1,500.00 $33,000.00", 3, 4],
    ["2023 $2,200.00 $450.00 $2,650.00 $49,000.00", 5, 4],
    ["2024 $3,200.00 $650.00 $3,850.00 $68,500.00 $68,500.00", 7, 5],
    // The one amount left could be a contribution or the earnings.
    ["2018 $1,500.00", 3, 1],
    ["2018", 3, 0],
  ])(
    "has an unexpected count of dollar amounts, and isn't in the earnings record: %s",
    (row, expected, found) => {
      expect(readEarningsTable(row, balanceDate)).toMatchObject({
        earningsRecord: new Map(),
        flaggedEarningsTableRows: [
          { reason: { kind: "unexpectedAmountCount", expected, found } },
        ],
      });
    },
  );

  test.each([
    "2018 50k",
    "2018 33,00",
    "2018 -33000",
    "2018 33000 34000",
    "2018 $1,500.00 $1,500.00 $33,000.00 $33,00.00",
    "2018 $1,500.00 $1,500.00 33000",
    // Below zero, written three ways.
    "2018 $1,500.00 $1,500.00 -$33,000.00",
    "2018 $1,500.00 $1,500.00 \u2212$33,000.00",
    "2018 $1,500.00 $1,500.00 ($33,000.00)",
  ])("has an amount that can't be read: %s", (row) => {
    expect(readEarningsTable(row, balanceDate)).toMatchObject({
      earningsRecord: new Map(),
      flaggedEarningsTableRows: [{ reason: { kind: "unreadableAmount" } }],
    });
  });

  // CPP began in 1966, and a statement has no row for a year still to come.
  test("is for a year before 1966 or after the balance date's year", () => {
    const { earningsRecord, flaggedEarningsTableRows } = readEarningsTable(
      ["1965 4000", "1966 5000", "2025 60000", "2027 65000"].join("\n"),
      balanceDate,
    );
    expect(earningsRecord).toEqual(
      new Map([
        [1966, 5_000],
        [2025, 60_000],
      ]),
    );
    expect(flaggedEarningsTableRows).toEqual([
      {
        lineNumber: 1,
        year: 1965,
        reason: { kind: "yearOutOfRange", earliest: 1966, latest: 2026 },
      },
      {
        lineNumber: 4,
        year: 2027,
        reason: { kind: "yearOutOfRange", earliest: 1966, latest: 2026 },
      },
    ]);
  });

  test.each(["2018M 33000", "20188 33000", "33000 2018", "Total $33,000.00"])(
    "has amounts but doesn't start with a year: %s",
    (row) => {
      expect(readEarningsTable(row, balanceDate)).toMatchObject({
        earningsRecord: new Map(),
        flaggedEarningsTableRows: [
          { lineNumber: 1, year: null, reason: { kind: "unreadableYear" } },
        ],
      });
    },
  );

  test("is found by its line number and year", () => {
    expect(
      readEarningsTable("2017 32000\n\n2018 50k\n2019 34000", balanceDate)
        .flaggedEarningsTableRows,
    ).toEqual([
      { lineNumber: 3, year: 2018, reason: { kind: "unreadableAmount" } },
    ]);
  });
});

describe("the earnings record", () => {
  test("ignores header lines, code letters and the row for the balance date's year, whatever amounts that row has", () => {
    expect(
      readEarningsTable(
        [
          "Earnings to 2025",
          "Year\tYour contributions\tYour pensionable earnings",
          "\tBase portion\tFirst additional portion\tSecond additional portion\tTotal\tBase portion\tFirst additional portion\tSecond additional portion",
          "2017\t$1,400.00\t$1,400.00\t$32,000.00 M",
          "2018\t\t$1,500.00\t \t$1,500.00\t$33,000.00B\r",
          "",
          "2026\t$900.00\t$20,000.00",
        ].join("\n"),
        balanceDate,
      ),
    ).toEqual({
      earningsRecord: new Map([
        [2017, 32_000],
        [2018, 33_000],
      ]),
      duplicateYears: [],
      missingYears: [],
      flaggedEarningsTableRows: [],
    });
  });

  test("has a row for each line, however the pasted text breaks its lines", () => {
    expect(
      readEarningsTable("2017 32000\u20282018 33000\r\n2019 34000", balanceDate)
        .earningsRecord,
    ).toEqual(
      new Map([
        [2017, 32_000],
        [2018, 33_000],
        [2019, 34_000],
      ]),
    );
  });

  test("has the last row's earnings for a year with more than one row", () => {
    expect(
      readEarningsTable(
        ["2017 31000", "2018 33000", "2017 32000", "2017 32500"].join("\n"),
        balanceDate,
      ),
    ).toMatchObject({
      earningsRecord: new Map([
        [2017, 32_500],
        [2018, 33_000],
      ]),
      duplicateYears: [2017],
    });
  });

  test("is missing each year with no row between its first year and its last year", () => {
    expect(
      readEarningsTable(
        ["2018 33000", "2012 25000", "2014 28000"].join("\n"),
        balanceDate,
      ).missingYears,
    ).toEqual([2013, 2015, 2016, 2017]);
  });

  test("isn't missing a year whose row can't be read", () => {
    expect(
      readEarningsTable(
        ["2014 28000", "2015 50k", "2017 32000"].join("\n"),
        balanceDate,
      ).missingYears,
    ).toEqual([2016]);
  });

  test("is missing no year before its first year or after its last year", () => {
    expect(
      readEarningsTable(
        ["9999 1", "2017 32000", "2018 33000", "2020 50k"].join("\n"),
        balanceDate,
      ).missingYears,
    ).toEqual([]);
  });
});
