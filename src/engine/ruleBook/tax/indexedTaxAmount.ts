import { roundHalfUp } from "@/engine/ruleBook/rounding";
import {
  priceIndexedAmountIn,
  type BaseAmount,
  type Inflation,
  type PublishedYearlyFigures,
} from "@/engine/ruleBook/yearlyFigures";

// ITA s.117.1(1) and (3), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
// BC Income Tax Act s.4.52(2) and (5), 2026: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.52
/** The tax amount for `year`, in whole dollars. */
export const indexedTaxAmountIn = (
  year: number,
  baseAmount: BaseAmount,
  indexationFactors: PublishedYearlyFigures<number>,
  inflation: Inflation,
) =>
  // Each year grows the year before's unrounded amount, so rounding never builds up.
  roundHalfUp(
    priceIndexedAmountIn(year, { baseAmount, indexationFactors, inflation }),
    1,
  );
