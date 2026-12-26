/** A person's two incomes that decide their tax for a year. */
// The 2025 return for BC, Steps 3 and 4: https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5010-r/5010-r-25e.pdf
export interface NetAndTaxableIncome {
  /** Line 23600, which decides how much of a credit that shrinks is left. */
  netIncome: number;
  /** Line 26000, which the tax brackets apply to. */
  taxableIncome: number;
}
