/** A slice of taxable income taxed at one rate. It ends at the next tax bracket's threshold. */
export interface TaxBracket {
  /** The taxable income the tax bracket starts above. */
  readonly threshold: number;
  readonly rate: number;
}
