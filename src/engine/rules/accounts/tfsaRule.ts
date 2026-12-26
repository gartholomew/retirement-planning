import { federalIndexationFactors } from "@/engine/rules/indexationFactors";
import { roundHalfUp } from "@/engine/rules/rounding";
import {
  priceIndexedAmountIn,
  type Inflation,
} from "@/engine/rules/yearlyFigures";

// ITA s.207.01(1) "TFSA dollar limit" (d), 2016 on: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
/**
 * The TFSA dollar limit the TFSA rule gives for any year from 2009: $5,000 indexed since 2009, to the nearest $500. The
 * law spells out the limits before 2016, and the rule gives the same ones, except 2015's.
 */
export const tfsaDollarLimitFromRuleIn = (year: number, inflation: Inflation) =>
  roundHalfUp(
    priceIndexedAmountIn(year, {
      baseAmount: 5_000,
      baseYear: 2009,
      indexationFactors: federalIndexationFactors,
      inflation,
    }),
    500,
  );
