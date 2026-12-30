import { federalIndexationFactors } from "@/engine/ruleBook/indexationFactors";
import { indexedTaxAmountIn } from "@/engine/ruleBook/tax/indexedTaxAmount";
import type { SeniorsCreditFigures } from "@/engine/ruleBook/tax/seniorsCreditFigures";
import type { TaxBracket } from "@/engine/ruleBook/tax/taxBracket";
import type { BaseAmount, Inflation } from "@/engine/ruleBook/yearlyFigures";

/** The figures federal tax is worked out from. */
export interface FederalTaxFigures extends SeniorsCreditFigures {
  /** From the lowest. */
  readonly taxBrackets: readonly TaxBracket[];
  /** What each dollar of a credit amount takes off the tax. */
  readonly creditRate: number;
  /**
   * A person's amount is `maximum` up to `fullUpToNetIncome`, then falls evenly to `minimum` at
   * `minimumFromNetIncome`.
   */
  readonly basicPersonalAmountFigures: {
    readonly maximum: number;
    readonly minimum: number;
    readonly fullUpToNetIncome: number;
    readonly minimumFromNetIncome: number;
  };
  /** The most of a year's pay that counts as a credit amount. */
  readonly maximumCanadaEmploymentAmount: number;
  /** The net income, before the OAS recovery tax comes off it, that the tax starts above. */
  readonly oasRecoveryThreshold: number;
  /** The share of each dollar above the OAS recovery threshold that the tax takes. */
  readonly oasRecoveryTaxRate: number;
  /** The share of a capital gain that's taxed. */
  readonly capitalGainsInclusionRate: number;
}

/** The federal tax figures for any year from 2026, whose rates hold until the law changes them. */
export function federalTaxFiguresIn(
  year: number,
  inflation: Inflation,
): FederalTaxFigures {
  const indexedAmount = (baseAmount: BaseAmount) =>
    indexedTaxAmountIn(year, baseAmount, federalIndexationFactors, inflation);
  // ITA s.117(2), 2026, which states the amounts for 2025: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.html
  const lowestRate = 0.14;
  const fourthBracketThreshold = indexedAmount({
    amount: 177_882,
    year: 2025,
  });
  const topBracketThreshold = indexedAmount({ amount: 253_414, year: 2025 });
  return {
    taxBrackets: [
      { threshold: 0, rate: lowestRate },
      { threshold: indexedAmount({ amount: 57_375, year: 2025 }), rate: 0.205 },
      { threshold: indexedAmount({ amount: 114_750, year: 2025 }), rate: 0.26 },
      { threshold: fourthBracketThreshold, rate: 0.29 },
      { threshold: topBracketThreshold, rate: 0.33 },
    ],
    // ITA s.248(1) "appropriate percentage", 2026: the lowest rate in s.117(2): https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-248.html
    creditRate: lowestRate,
    // ITA s.118(1.1), 2026, which states the maximum for 2023 and the minimum for 2020: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
    basicPersonalAmountFigures: {
      maximum: indexedAmount({ amount: 15_000, year: 2023 }),
      minimum: indexedAmount({ amount: 12_298, year: 2020 }),
      fullUpToNetIncome: fourthBracketThreshold,
      minimumFromNetIncome: topBracketThreshold,
    },
    // ITA s.118(2), 2026, which states the maximum for 2009 and the net income for 1999: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
    ageAmountFigures: {
      maximum: indexedAmount({ amount: 6_408, year: 2009 }),
      fullUpToNetIncome: indexedAmount({ amount: 25_921, year: 1999 }),
      reductionRate: 0.15,
    },
    // ITA s.118(3), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
    // s.117.1(2) doesn't name it, so it's never indexed: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
    maximumPensionIncomeAmount: 2_000,
    // ITA s.118(10), 2026, which states the amount for 2007: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
    maximumCanadaEmploymentAmount: indexedAmount({ amount: 1_000, year: 2007 }),
    // ITA s.180.2(2), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-180.2.html
    // The act states the threshold as $50,000, from before 2000, when another formula set the indexation factors. So
    // this starts from the one CRA published for 2026: https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
    oasRecoveryThreshold: indexedAmount({ amount: 95_323, year: 2026 }),
    oasRecoveryTaxRate: 0.15,
    // ITA s.38(a), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-38.html
    capitalGainsInclusionRate: 0.5,
  };
}
