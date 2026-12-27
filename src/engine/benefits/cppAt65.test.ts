import { describe, expect, test } from "vitest";
import { cppAt65 } from "@/engine/benefits";

// More than any year's YAMPE.
const aboveEveryCeiling = 100_000;

const sameEarningsEachYear = (
  firstYear: number,
  lastYear: number,
  earnings: number,
) =>
  new Map(
    Array.from({ length: lastYear - firstYear + 1 }, (_, index) => [
      firstYear + index,
      earnings,
    ]),
  );

describe("CPP at 65", () => {
  test("is the published maximum for someone always above the ceilings", () => {
    // Service Canada's maximum at 65 for a pension that starts in January 2026:
    // https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html
    expect(
      cppAt65({
        born: { year: 1960, month: 12 },
        earningsRecord: sameEarningsEachYear(1979, 2025, aboveEveryCeiling),
        balanceDate: { year: 2025, month: 12 },
      }),
    ).toBe(1_507.65);
  });

  // Runs of https://cppestimate.ca/ on 2026-12-26, for someone born in January 1961 with these invented earnings under
  // "My Earnings", every other year at $0 and the rates left at their defaults. Each expected value is its "CPPEstimate.ca
  // at 65", in whole dollars.
  const middleEarningsWithFourYearsOff = new Map([
    [1983, 9_000],
    [1984, 10_500],
    [1985, 12_000],
    [1986, 13_500],
    [1987, 15_000],
    [1988, 16_500],
    [1989, 18_000],
    [1990, 19_500],
    [1991, 21_000],
    [1996, 22_000],
    [1997, 23_000],
    [1998, 24_000],
    [1999, 25_000],
    [2000, 26_000],
    [2001, 27_000],
    [2002, 28_000],
    [2003, 29_000],
    [2004, 30_000],
    [2005, 31_000],
    [2006, 32_000],
    [2007, 33_000],
    [2008, 34_000],
    [2009, 35_000],
    [2010, 36_000],
    [2011, 37_000],
    [2012, 38_000],
    [2013, 39_000],
    [2014, 40_000],
    [2015, 41_000],
    [2016, 42_000],
    [2017, 43_000],
    [2018, 44_000],
    [2019, 45_000],
    [2020, 46_000],
    [2021, 47_000],
    [2022, 48_000],
    [2023, 49_000],
    [2024, 50_000],
    [2025, 51_000],
  ]);
  const highEarningsFromAge43 = new Map([
    [2004, 38_000],
    [2005, 41_100],
    [2006, 42_100],
    [2007, 40_000],
    [2008, 44_900],
    [2009, 46_300],
    [2010, 47_200],
    [2011, 48_300],
    [2012, 50_100],
    [2013, 51_100],
    [2014, 52_500],
    [2015, 53_600],
    [2016, 54_900],
    [2017, 55_300],
    [2018, 55_900],
    [2019, 57_400],
    [2020, 52_000],
    [2021, 61_600],
    [2022, 64_900],
    [2023, 66_600],
    [2024, 73_200],
    [2025, 77_000],
  ]);
  const elevenYearsOfEarnings = new Map([
    [2010, 30_000],
    [2011, 31_000],
    [2012, 32_000],
    [2013, 33_000],
    [2014, 34_000],
    [2015, 35_000],
    [2016, 36_000],
    [2017, 37_000],
    [2018, 38_000],
    [2019, 39_000],
    [2020, 40_000],
  ]);
  const cppIn2026 = (earningsRecord: ReadonlyMap<number, number>) =>
    cppAt65({
      born: { year: 1961, month: 1 },
      earningsRecord,
      balanceDate: { year: 2025, month: 12 },
    });

  test.each([
    [
      "middle earnings with four years off",
      middleEarningsWithFourYearsOff,
      1_053,
    ],
    ["high earnings from age 43", highEarningsFromAge43, 868],
    ["eleven years of earnings", elevenYearsOfEarnings, 271],
  ])("matches cppestimate.ca for %s", (_, earningsRecord, expectedCpp) => {
    expect(Math.round(cppIn2026(earningsRecord))).toBe(expectedCpp);
  });

  test("counts a year at the basic exemption or below as zero", () => {
    // CPP Act s.52(3)(a), 2026: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-52.html
    // The basic exemption is $3,500 in 2000.
    const cppWithEarningsIn2000 = (earnings: number) =>
      cppIn2026(new Map([...elevenYearsOfEarnings, [2000, earnings]]));
    expect(cppWithEarningsIn2000(3_500)).toBe(cppWithEarningsIn2000(0));
    expect(cppWithEarningsIn2000(3_600)).toBeGreaterThan(
      cppWithEarningsIn2000(0),
    );
  });

  test("scales the basic exemption to the months a year has in the contributory period", () => {
    // CPP Act s.19(a), 2026: 18 in June 2025, so 6 of the year's 12 months count, and half of $3,500 is exempt:
    // https://laws-lois.justice.gc.ca/eng/acts/C-8/section-19.html
    const cppWithEarningsIn2025 = (earnings: number) =>
      cppAt65({
        born: { year: 2007, month: 6 },
        earningsRecord: new Map([[2025, earnings]]),
        balanceDate: { year: 2025, month: 12 },
      });
    expect(cppWithEarningsIn2025(1_750)).toBe(0);
    expect(cppWithEarningsIn2025(1_800)).toBeGreaterThan(0);
  });

  test.each([
    ["middle earnings with four years off", middleEarningsWithFourYearsOff],
    ["high earnings from age 43", highEarningsFromAge43],
    ["eleven years of earnings", elevenYearsOfEarnings],
  ])(
    "never falls when a past year's earnings rise, for %s",
    (_, earningsRecord) => {
      for (let year = 1979; year <= 2025; year++) {
        const earnings = earningsRecord.get(year) ?? 0;
        const cppByRise = [0, 1, 1_000, 5_000, 20_000, 80_000].map((rise) =>
          cppIn2026(new Map([...earningsRecord, [year, earnings + rise]])),
        );
        expect(cppByRise, `earnings rising in ${String(year)}`).toEqual(
          cppByRise.toSorted((a, b) => a - b),
        );
      }
    },
  );

  test("ignores earnings before the month after the 18th birthday", () => {
    // 18 in December 2025, so the contributory period would start in January 2026, when the pension starts.
    expect(
      cppAt65({
        born: { year: 2007, month: 12 },
        earningsRecord: new Map([[2025, aboveEveryCeiling]]),
        balanceDate: { year: 2025, month: 12 },
      }),
    ).toBe(0);
  });

  test("scales the ceilings to the months a year has in the contributory period", () => {
    // With under 120 months in the period, each month at the ceilings adds the same amount.
    const cppPerMonthInPeriod = (birthMonth: number) =>
      cppAt65({
        born: { year: 2007, month: birthMonth },
        earningsRecord: new Map([[2025, aboveEveryCeiling]]),
        balanceDate: { year: 2025, month: 12 },
      }) /
      (12 - birthMonth);
    expect(cppPerMonthInPeriod(6)).toBeCloseTo(cppPerMonthInPeriod(1), 2);
  });

  // The pensions below start before 2019, so they have only a base part.
  const cppIn2018 = (
    born: { year: number; month: number },
    earningsRecord: ReadonlyMap<number, number>,
  ) =>
    cppAt65({ born, earningsRecord, balanceDate: { year: 2017, month: 12 } });
  // Service Canada's maximum at 65 for a pension that starts in 2018:
  // https://www.canada.ca/en/employment-social-development/programs/pensions/pension/statistics/2018-quarterly-january-march.html
  const maximumIn2018 = 1_134.17;

  test("starts the month after the balance date", () => {
    // 18 in December 1992, so 305 months from January 1993 to May 2018, and 52 drop. The 60 from 1993 to 1997 and the 5
    // in 2018 are at zero, so 240 of the 253 left are at the ceiling.
    expect(
      cppAt65({
        born: { year: 1974, month: 12 },
        earningsRecord: sameEarningsEachYear(1998, 2017, aboveEveryCeiling),
        balanceDate: { year: 2018, month: 5 },
      }),
    ).toBeCloseTo((maximumIn2018 * 240) / 253, 1);
  });

  test("averages over at least 120 months", () => {
    // CPP Act s.48(1), 2026: 18 in December 2012, so 60 months from 2013 to 2017:
    // https://laws-lois.justice.gc.ca/eng/acts/C-8/section-48.html
    const fiveYearsAtTheCeiling = sameEarningsEachYear(
      2013,
      2017,
      aboveEveryCeiling,
    );
    expect(
      cppIn2018({ year: 1994, month: 12 }, fiveYearsAtTheCeiling),
    ).toBeCloseTo(maximumIn2018 / 2, 1);
  });

  test("drops the lowest 17% of months, rounded up to a whole month", () => {
    // CPP Act s.48(4): 18 in February 1978, so 478 months from March 1978 to December 2017. 17% is 81.26, so 82 months
    // drop: the 10 in 1978 and the 72 from 1979 to 1984.
    const born = { year: 1960, month: 2 };
    expect(
      cppIn2018(born, sameEarningsEachYear(1985, 2017, aboveEveryCeiling)),
    ).toBe(maximumIn2018);
    expect(
      cppIn2018(born, sameEarningsEachYear(1986, 2017, aboveEveryCeiling)),
    ).toBeLessThan(maximumIn2018);
  });

  test("drops exactly 17% when that's a whole number of months", () => {
    // 18 in December 1992, so 300 months from 1993 to 2017, and 51 drop. With 60 months at zero, 240 of the 249 left are
    // at the ceiling.
    expect(
      cppIn2018(
        { year: 1974, month: 12 },
        sameEarningsEachYear(1998, 2017, aboveEveryCeiling),
      ),
    ).toBeCloseTo((maximumIn2018 * 240) / 249, 1);
  });

  test("drops one more low month for each month after 65", () => {
    // CPP Act s.48(3) and (4): 600 months from 1968 to 2017, 36 of them after turning 65 in December 2014. 17% of the
    // other 564 is 95.88, so 36 + 96 months drop: the 11 years from 1968 to 1978.
    const born = { year: 1949, month: 12 };
    expect(
      cppIn2018(born, sameEarningsEachYear(1979, 2017, aboveEveryCeiling)),
    ).toBe(maximumIn2018);
    expect(
      cppIn2018(born, sameEarningsEachYear(1980, 2017, aboveEveryCeiling)),
    ).toBeLessThan(maximumIn2018);
  });

  test("ignores earnings after 70", () => {
    // CPP Act s.49(b)(i), 2026: 70 in December 2014: https://laws-lois.justice.gc.ca/eng/acts/C-8/section-49.html
    expect(
      cppIn2018(
        { year: 1944, month: 12 },
        sameEarningsEachYear(2015, 2017, aboveEveryCeiling),
      ),
    ).toBe(0);
  });
});
