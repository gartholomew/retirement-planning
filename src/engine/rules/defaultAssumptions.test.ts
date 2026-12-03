import { describe, expect, test } from "vitest";
import { defaultAssumptions } from "@/engine/rules/defaultAssumptions";

describe("the default assumptions", () => {
  test("are the figures their sources give, each labelled with its source", () => {
    expect(defaultAssumptions).toEqual({
      // FP Canada Standards Council and Institute of Financial Planning, Projection Assumption Guidelines 2026:
      // https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026.pdf
      // The illustrative portfolio's return before fees, p.27.
      investmentReturn: { value: 0.048, sourceLabel: "PAG 2026" },
      // The guidelines' inflation, p.26.
      inflation: { value: 0.021, sourceLabel: "PAG 2026" },
      // Inflation plus 1 point, p.26.
      wageGrowth: { value: 0.031, sourceLabel: "PAG 2026" },
      // The guidelines' borrowing rate, p.26.
      mortgageRenewalRate: { value: 0.044, sourceLabel: "PAG 2026" },
      // The illustrative portfolio's 1.56 points of interest and a third of its 3.2 points of equity return, p.19, over
      // its 4.76% return, p.27.
      nonRegisteredInterestShare: {
        value: 0.55,
        sourceLabel: "Worked out from PAG 2026",
      },
      // TD's closed mortgages, 2026: https://www.td.com/ca/en/personal-banking/products/mortgages/pay-off-mortgage-faster
      mortgagePrepaymentPrivilege: {
        value: 0.15,
        sourceLabel: "A common mortgage contract",
      },
      // Near 1 / √2, one person's share of a couple's spending on Statistics Canada's equivalence scale, 2021 Census
      // Dictionary: https://www12.statcan.gc.ca/census-recensement/2021/ref/dict/az/definition-eng.cfm?ID=fam021
      survivorSpending: {
        value: 0.7,
        sourceLabel: "Near Statistics Canada's 71%",
      },
    });
  });
});
