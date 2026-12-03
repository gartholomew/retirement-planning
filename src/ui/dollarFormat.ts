/** Whole dollars, such as $72,000. */
export const dollarFormat: Intl.NumberFormatOptions = {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
};

/** Writes an amount in whole dollars, for text outside a number field. */
export const dollars = new Intl.NumberFormat("en-CA", dollarFormat);
