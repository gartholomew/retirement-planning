import type { Mortgage } from "@/engine/schema";

type Terms = Pick<Mortgage, "balance" | "rate" | "paymentsPerYear">;

export function interestPerPayment({
  balance,
  rate,
  paymentsPerYear,
}: Terms): number {
  // Canadian lenders state a mortgage rate compounded half-yearly, not in advance, as the Interest Act,
  // R.S.C. 1985, c. I-15, s.6 allows.
  return balance * ((1 + rate / 2) ** (2 / paymentsPerYear) - 1);
}
