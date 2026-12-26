import type { PublishedYearlyFigures } from "@/engine/rules/yearlyFigures";

/** Each tax year's federal indexation factor, as a fraction, from the first year the TFSA rule indexes its $5,000. */
export const federalIndexationFactors: PublishedYearlyFigures<number> = new Map(
  [
    // ITA s.117.1(1), 2010 to 2027: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
    // The oldest copy found of CRA's page starts at 2013, so 2010 to 2012 come from s.117.1's formula and Statistics
    // Canada's Consumer Price Index: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000401
    [2010, 0.006],
    [2011, 0.014],
    [2012, 0.028],
    // From an archived copy of CRA's page, 2013 to 2016: https://web.archive.org/web/20160621193158/http://www.cra-arc.gc.ca/tx/ndvdls/fq/ndxtn-eng.html
    [2013, 0.02],
    [2014, 0.009],
    [2015, 0.017],
    [2016, 0.013],
    // From a later copy, 2017 to 2020: https://web.archive.org/web/20191220214046/https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
    [2017, 0.014],
    [2018, 0.015],
    [2019, 0.022],
    [2020, 0.019],
    // From a later copy, 2020 to 2023: https://web.archive.org/web/20230125030917/https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
    [2021, 0.01],
    [2022, 0.024],
    [2023, 0.063],
    // From CRA's page today, which shows the latest four years: https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
    [2024, 0.047],
    [2025, 0.027],
    [2026, 0.02],
    [2027, 0.026],
  ],
);
