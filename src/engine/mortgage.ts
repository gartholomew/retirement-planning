import type { Mortgage, YearMonth } from "@/engine/schema";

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

/**
 * The month of the last payment, counting from the end of `from`'s month. Renewals keep this month, since each
 * one resets the payment so the mortgage ends when the current payment would have ended it.
 */
export function payoffMonth(
  mortgage: Terms & Pick<Mortgage, "regularPayment">,
  from: YearMonth,
): YearMonth {
  const ratePerPayment = interestPerPayment({ ...mortgage, balance: 1 });
  const payments =
    -Math.log(1 - interestPerPayment(mortgage) / mortgage.regularPayment) /
    Math.log(1 + ratePerPayment);
  const months =
    from.month -
    1 +
    Math.ceil((Math.ceil(payments) * 12) / mortgage.paymentsPerYear);
  return {
    year: from.year + Math.floor(months / 12),
    month: (months % 12) + 1,
  };
}
