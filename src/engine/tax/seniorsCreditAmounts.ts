import type { SeniorsCreditFigures } from "@/engine/ruleBook";
import { creditLeftAt } from "@/engine/tax/creditLeft";
import type { PersonTaxFacts } from "@/engine/tax/personTaxFacts";

/** A person's seniors' credit amounts, federal or BC, from that government's figures. */
// ITA s.118(2) and (3), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
// ITA s.118(7) "pension income", 2026: what a RRIF pays counts from 65. Before 65 it counts only when a partner's death
// passed it on, which this leaves out: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
// BC Income Tax Act s.4.31 and s.4.32, 2026, give BC's to whoever gets the federal ones: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01#section4.31
export function seniorsCreditAmountsFrom(
  { netIncome, ageAtYearEnd, rrifPayments }: PersonTaxFacts,
  { ageAmountFigures, maximumPensionIncomeAmount }: SeniorsCreditFigures,
) {
  if (ageAtYearEnd < 65) return { ageAmount: 0, pensionIncomeAmount: 0 };
  return {
    ageAmount: creditLeftAt(netIncome, ageAmountFigures),
    pensionIncomeAmount: Math.min(rrifPayments, maximumPensionIncomeAmount),
  };
}
