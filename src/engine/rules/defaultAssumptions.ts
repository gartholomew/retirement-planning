const guidelinesSourceLabel = "PAG 2026";

/** Every assumption's default but each person's death age, with the label naming its source. */
export const defaultAssumptions = {
  // FP Canada Standards Council and Institute of Financial Planning, Projection Assumption Guidelines 2026:
  // https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026.pdf
  // The illustrative portfolio's return before fees, p.27. The planner subtracts no fees.
  investmentReturn: { value: 0.048, sourceLabel: guidelinesSourceLabel },
  // The guidelines' inflation, p.26.
  inflation: { value: 0.021, sourceLabel: guidelinesSourceLabel },
  // Inflation plus 1 point, p.26.
  wageGrowth: { value: 0.031, sourceLabel: guidelinesSourceLabel },
  // The guidelines' borrowing rate, p.26.
  mortgageRenewalRate: { value: 0.044, sourceLabel: guidelinesSourceLabel },
  // The illustrative portfolio earns 1.56 points of interest and 3.2 points of equity return, of its 4.76% return, p.27.
  // A third of equity return is taken as dividends, p.19, which the planner taxes as interest. (1.56 + 3.2 / 3) / 4.76
  // is 55%.
  nonRegisteredInterestShare: {
    value: 0.55,
    sourceLabel: `Worked out from ${guidelinesSourceLabel}`,
  },
  // TD's closed mortgages let 15% of the amount first borrowed be prepaid each year, 2026:
  // https://www.td.com/ca/en/personal-banking/products/mortgages/pay-off-mortgage-faster
  // FCAC says prepayment privileges vary from lender to lender:
  // https://www.canada.ca/en/financial-consumer-agency/services/mortgages/reduce-prepayment-penalties.html
  mortgagePrepaymentPrivilege: {
    value: 0.15,
    sourceLabel: "A common mortgage contract",
  },
  // A round figure near 71%, one person's share of a couple's spending on Statistics Canada's equivalence scale: the
  // square root of the number of people in the household. 2021 Census Dictionary:
  // https://www12.statcan.gc.ca/census-recensement/2021/ref/dict/az/definition-eng.cfm?ID=fam021
  survivorSpending: {
    value: 0.7,
    sourceLabel: "Near Statistics Canada's 71%",
  },
};

/** Each default assumption's value, without its source label. */
export const defaultAssumptionValues =
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.fromEntries types its keys as strings, but they're the default assumptions' own.
  Object.fromEntries(
    Object.entries(defaultAssumptions).map(([assumption, { value }]) => [
      assumption,
      value,
    ]),
  ) as Record<keyof typeof defaultAssumptions, number>;

// TD, 2026: https://stories.td.com/ca/en/article/mortgage-renewal-101
/** The smallest prepayment the lender takes, under the same mortgage contract as the default prepayment privilege. */
export const minimumPrepayment = 100;
