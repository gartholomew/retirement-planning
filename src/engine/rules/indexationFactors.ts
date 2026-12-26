import type { PublishedYearlyFigures } from "@/engine/rules/yearlyFigures";

/** Each tax year's federal indexation factor, as a fraction, from 2010: the first year that raises the TFSA dollar limit. */
export const federalIndexationFactors: PublishedYearlyFigures<number> = new Map(
  [
    // ITA s.117.1(1), 2010 to 2027: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
    // CRA's page no longer shows 2010 to 2012, so these come from s.117.1's formula and Statistics Canada's Consumer
    // Price Index: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000401
    [2010, 0.006],
    [2011, 0.014],
    [2012, 0.028],
    // From CRA's page, which shows the latest four years: https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
    // Archived copies show the earlier ones, such as 2013 to 2016: https://web.archive.org/web/20160621193158/http://www.cra-arc.gc.ca/tx/ndvdls/fq/ndxtn-eng.html
    [2013, 0.02],
    [2014, 0.009],
    [2015, 0.017],
    [2016, 0.013],
    [2017, 0.014],
    [2018, 0.015],
    [2019, 0.022],
    [2020, 0.019],
    [2021, 0.01],
    [2022, 0.024],
    [2023, 0.063],
    [2024, 0.047],
    [2025, 0.027],
    [2026, 0.02],
    [2027, 0.026],
  ],
);
