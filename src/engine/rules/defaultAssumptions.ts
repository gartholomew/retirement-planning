/**
 * The smallest prepayment the lender takes, as TD's article on renewing gives it beside its open mortgages. The default
 * prepayment privilege's source cites it.
 */
export const minimumPrepayment = 100;

const projectionAssumptionGuidelines: Citation = {
  publisher: "Institute of Financial Planning and FP Canada Standards Council",
  title: "Projection Assumption Guidelines",
  year: 2026,
  url: "https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026.pdf",
};

/**
 * Every assumption's default but each person's death age, with its source. A source is shown on screen, and is the
 * citation for its default and for the figures it names.
 */
export const defaultAssumptions = {
  investmentReturn: {
    value: 0.048,
    source: {
      reasoning:
        "The illustrative portfolio's return before fees, p.27. The planner subtracts no fees.",
      citations: [projectionAssumptionGuidelines],
    },
  },
  inflation: {
    value: 0.021,
    source: {
      reasoning: "The guidelines' inflation, p.26.",
      citations: [projectionAssumptionGuidelines],
    },
  },
  wageGrowth: {
    value: 0.031,
    source: {
      reasoning: "Inflation plus 1 point, p.26.",
      citations: [projectionAssumptionGuidelines],
    },
  },
  mortgageRenewalRate: {
    value: 0.044,
    source: {
      reasoning: "The guidelines' borrowing rate, p.26.",
      citations: [projectionAssumptionGuidelines],
    },
  },
  nonRegisteredInterestShare: {
    value: 0.55,
    source: {
      reasoning:
        "The illustrative portfolio earns 1.56 points of interest and 3.2 points of equity return, of its 4.76% return, p.27. A third of equity return is taken as dividends, p.19, which the planner taxes as interest. (1.56 + 3.2 ÷ 3) ÷ 4.76 is 55%. An all-stock account earns only equity return, so its share is that third, about 33%.",
      citations: [projectionAssumptionGuidelines],
    },
  },
  mortgagePrepaymentPrivilege: {
    value: 0.15,
    source: {
      reasoning: `TD's closed mortgages let 15% of the amount first borrowed be prepaid each year. The Financial Consumer Agency of Canada says prepayment privileges vary from lender to lender. TD's article on renewing gives $${minimumPrepayment.toLocaleString("en-CA")} as the smallest prepayment, beside its open mortgages.`,
      citations: [
        {
          publisher: "TD",
          title: "Tips to help you pay off your mortgage faster",
          year: 2026,
          url: "https://www.td.com/ca/en/personal-banking/products/mortgages/pay-off-mortgage-faster",
        },
        {
          publisher: "Financial Consumer Agency of Canada",
          title: "Mortgage fees: Prepayment penalties",
          year: 2025,
          url: "https://www.canada.ca/en/financial-consumer-agency/services/mortgages/reduce-prepayment-penalties.html",
        },
        {
          publisher: "TD",
          title:
            "(Almost) everything you need to know about renewing a mortgage",
          year: 2024,
          url: "https://stories.td.com/ca/en/article/mortgage-renewal-101",
        },
      ],
    },
  },
  survivorSpending: {
    value: 0.7,
    source: {
      reasoning:
        "Statistics Canada's equivalence scale is the square root of the number of people in the household. On it, one person's spending is 1 ÷ √2 of a couple's, 71%. The default is a round figure near that.",
      citations: [
        {
          publisher: "Statistics Canada",
          title:
            "Dictionary, Census of Population: Low-income measure, after tax (LIM-AT)",
          year: 2021,
          url: "https://www12.statcan.gc.ca/census-recensement/2021/ref/dict/az/definition-eng.cfm?ID=fam021",
        },
      ],
    },
  },
} satisfies Record<string, { value: number; source: Source }>;

/** Each default assumption's value, without its source. */
export const defaultAssumptionValues =
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.fromEntries types its keys as strings, but they're the default assumptions' own.
  Object.fromEntries(
    Object.entries(defaultAssumptions).map(([assumption, { value }]) => [
      assumption,
      value,
    ]),
  ) as Record<keyof typeof defaultAssumptions, number>;

/** Why a default has its value: the reasoning, with its page numbers and arithmetic, and the documents it rests on. */
interface Source {
  reasoning: string;
  citations: [Citation, ...Citation[]];
}

/** A document a source rests on. */
interface Citation {
  publisher: string;
  title: string;
  /** The year the document is dated, or, for a page without a date, the year it was read. */
  year: number;
  url: string;
}
