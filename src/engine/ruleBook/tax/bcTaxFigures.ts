import { bcIndexationFactors } from "@/engine/ruleBook/indexationFactors";
import { indexedTaxAmountIn } from "@/engine/ruleBook/tax/indexedTaxAmount";
import type { SeniorsCreditFigures } from "@/engine/ruleBook/tax/seniorsCreditFigures";
import type { ShrinkingCreditFigures } from "@/engine/ruleBook/tax/shrinkingCreditFigures";
import type { TaxBracket } from "@/engine/ruleBook/tax/taxBracket";
import type { BaseAmount, Inflation } from "@/engine/ruleBook/yearlyFigures";

/** The figures BC tax is worked out from. */
export interface BcTaxFigures extends SeniorsCreditFigures {
  /** From the lowest. */
  readonly taxBrackets: readonly TaxBracket[];
  /** What each dollar of a credit amount takes off the tax. */
  readonly creditRate: number;
  readonly basicPersonalAmount: number;
  readonly taxReductionCreditFigures: ShrinkingCreditFigures;
}

// Every section here is of the BC Income Tax Act: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01
// It gives most amounts as they were years ago, and s.4.52 says which year's indexing each one starts from.
/** The BC tax figures for any year from 2026, whose rates hold until the law changes them. */
export function bcTaxFiguresIn(
  year: number,
  inflation: Inflation,
): BcTaxFigures {
  const indexedAmount = (baseAmount: BaseAmount) =>
    indexedTaxAmountIn(year, baseAmount, bcIndexationFactors, inflation);
  // s.4.1(1)(a), 2026: an exception made by law, which raised the rate from 2025's 5.06%, as BC's tax rates page shows:
  // https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/tax-rates
  const lowestRate = 0.056;
  return {
    // s.4.1(1), 2026.
    taxBrackets: [
      { threshold: 0, rate: lowestRate },
      // s.4.52(3) and (4) index the $30,004 and $60,009 thresholds from 2001.
      { threshold: indexedAmount({ amount: 30_004, year: 2000 }), rate: 0.077 },
      { threshold: indexedAmount({ amount: 60_009, year: 2000 }), rate: 0.105 },
      // s.4.52(2) indexes the $70,000 and $85,000 thresholds from 2002.
      {
        threshold: indexedAmount({ amount: 70_000, year: 2001 }),
        rate: 0.1229,
      },
      { threshold: indexedAmount({ amount: 85_000, year: 2001 }), rate: 0.147 },
      // s.4.52(4.22) leaves the $150,000 threshold out of 2018's indexing.
      {
        threshold: indexedAmount({ amount: 150_000, year: 2018 }),
        rate: 0.168,
      },
      // s.4.52(4.23) leaves the $220,000 threshold out of 2020's indexing.
      {
        threshold: indexedAmount({ amount: 220_000, year: 2020 }),
        rate: 0.205,
      },
    ],
    // s.4(1) "appropriate percentage", 2026: the lowest rate in s.4.1(1).
    creditRate: lowestRate,
    // s.4.3(1.1), 2026. s.4.52(4.4) indexes the $9,713 from 2013.
    basicPersonalAmount: indexedAmount({ amount: 9_713, year: 2012 }),
    // s.4.31, 2026. s.4.52(3) and (4) index its two amounts from 2001.
    ageAmountFigures: {
      maximum: indexedAmount({ amount: 3_531, year: 2000 }),
      fullUpToNetIncome: indexedAmount({ amount: 26_284, year: 2000 }),
      reductionRate: 0.15,
    },
    // s.4.32, 2026. s.4.52(1) doesn't name it, so it's never indexed.
    maximumPensionIncomeAmount: 1_000,
    // s.4.301, 2026.
    taxReductionCreditFigures: {
      // An exception made by law: s.4.52(4.24) leaves the $690 out of 2026's indexing.
      maximum: indexedAmount({ amount: 690, year: 2026 }),
      // s.4.52(1)(b.1) leaves the $19,400 out of 2016's indexing.
      fullUpToNetIncome: indexedAmount({ amount: 19_400, year: 2016 }),
      reductionRate: 0.0356,
    },
  };
}
