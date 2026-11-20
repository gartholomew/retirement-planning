import type { Mortgage } from "./schema";

/** Interest on the balance for one payment period. */
export function interestPerPayment({
  balance,
  rate,
  paymentsPerYear,
}: Pick<Mortgage, "balance" | "rate" | "paymentsPerYear">): number {
  // Interest Act, R.S.C. 1985, c. I-15, s.6: a Canadian mortgage rate is compounded half-yearly, not in advance.
  return balance * ((1 + rate / 2) ** (2 / paymentsPerYear) - 1);
}
