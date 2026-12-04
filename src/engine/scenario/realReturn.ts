/** A dollar invested grows to 1 + the investment return in a year, while prices rise to 1 + inflation. */
export const realReturn = (investmentReturn: number, inflation: number) =>
  (1 + investmentReturn) / (1 + inflation) - 1;
