/** Whole dollars, such as $72,000. */
export const dollarFormat: Intl.NumberFormatOptions = {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
};

/** Writes an amount in whole dollars, for text outside a number field. */
export const dollars = new Intl.NumberFormat("en-CA", dollarFormat);

/** Writes a projection's amount to the nearest $100, so it claims no more precision than the projection has. */
export const dollarsToNearest100 = new Intl.NumberFormat("en-CA", {
  ...dollarFormat,
  roundingIncrement: 100,
});
