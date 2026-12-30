import {
  tfsaDollarLimitExceptions,
  tfsaDollarLimitsFromRule,
} from "@/engine/ruleBook/accounts/publishedYearlyFigures";
import { federalIndexationFactors } from "@/engine/ruleBook/indexationFactors";
import { roundHalfUp } from "@/engine/ruleBook/rounding";
import {
  priceIndexedAmountIn,
  type Inflation,
  type PublishedYearlyFigures,
} from "@/engine/ruleBook/yearlyFigures";

/** Each tax year's published TFSA dollar limit. */
export const tfsaDollarLimits: PublishedYearlyFigures<number> = new Map([
  ...tfsaDollarLimitsFromRule,
  ...tfsaDollarLimitExceptions,
]);

// ITA s.207.01(1) "TFSA dollar limit" (d), 2016 on: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
// ITA s.117.1(3) also rounds to the nearest dollar, but only the amounts s.117.1 names, and the TFSA's $5,000 isn't
// one: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
/**
 * The TFSA dollar limit the TFSA rule gives for any year from 2009: $5,000 indexed since 2009, to the nearest $500. The
 * law spells out the limits before 2016, and the rule gives the same ones, except 2015's.
 */
export const tfsaDollarLimitFromRuleIn = (year: number, inflation: Inflation) =>
  roundHalfUp(
    priceIndexedAmountIn(year, {
      baseAmount: { amount: 5_000, year: 2009 },
      indexationFactors: federalIndexationFactors,
      inflation,
    }),
    500,
  );
