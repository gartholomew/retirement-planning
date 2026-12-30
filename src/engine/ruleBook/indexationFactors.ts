import type { PublishedYearlyFigures } from "@/engine/ruleBook/yearlyFigures";

/**
 * Each tax year's federal indexation factor, as a fraction, from the first one that an amount in the rule book
 * grows by.
 */
export const federalIndexationFactors: PublishedYearlyFigures<number> = new Map(
  [
    // ITA s.117.1(1), 2000 to 2027: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
    // The oldest copy found of CRA's page starts at 2013, so 2000 to 2012 come from s.117.1's formula and Statistics
    // Canada's Consumer Price Index: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000401
    [2000, 0.014],
    [2001, 0.025],
    [2002, 0.03],
    [2003, 0.016],
    [2004, 0.033],
    [2005, 0.017],
    [2006, 0.022],
    [2007, 0.022],
    [2008, 0.019],
    [2009, 0.025],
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

/** Each tax year's BC indexation factor, as a fraction, from the first year the law indexes a BC tax bracket. */
export const bcIndexationFactors: PublishedYearlyFigures<number> = new Map([
  // BC Income Tax Act s.4.52(2), 2001 to 2026: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.52
  // BC's pages give no factor before 2025, so 2001 to 2024 come from s.4.52's formula and Statistics Canada's Consumer
  // Price Index for BC: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000401
  [2001, 0.016],
  [2002, 0.021],
  [2003, 0.017],
  [2004, 0.026],
  [2005, 0.019],
  [2006, 0.02],
  [2007, 0.019],
  [2008, 0.018],
  [2009, 0.02],
  [2010, 0.004],
  [2011, 0.008],
  [2012, 0.024],
  [2013, 0.015],
  [2014, 0.001],
  [2015, 0.007],
  [2016, 0.009],
  [2017, 0.018],
  [2018, 0.02],
  [2019, 0.026],
  [2020, 0.025],
  [2021, 0.011],
  [2022, 0.021],
  [2023, 0.06],
  [2024, 0.05],
  // From BC's page, 2025 and 2026: https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/basic
  [2025, 0.028],
  [2026, 0.022],
  // An exception made by law, 2027 to 2030: s.4.52(4.25) stops indexing under s.4.52(2). The basic personal amount is
  // indexed under s.4.52(4.6), which it doesn't name, but BC's page says the pause covers that amount too:
  // https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/basic
  [2027, 0],
  [2028, 0],
  [2029, 0],
  [2030, 0],
]);
