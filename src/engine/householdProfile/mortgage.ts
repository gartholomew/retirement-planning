import type { YearMonth } from "@/engine/dates";
import type {
  InterestTerms,
  Mortgage,
} from "@/engine/householdProfile/householdProfile";

export function interestPerPayment({
  balance,
  rate,
  paymentsPerYear,
}: InterestTerms): number {
  // Canadian lenders state a mortgage rate compounded half-yearly, not in advance, as the Interest Act,
  // R.S.C. 1985, c. I-15, s.6 allows: https://laws-lois.justice.gc.ca/eng/acts/I-15/section-6.html
  return balance * ((1 + rate / 2) ** (2 / paymentsPerYear) - 1);
}

/**
 * The month of the last payment at the current regular payment, counting from the end of `from`'s month. Each
 * renewal recomputes the payment to keep this month, whatever the renewal rate.
 */
export function payoffMonth(mortgage: Mortgage, from: YearMonth): YearMonth {
  const { balance, regularPayment, paymentsPerYear } = mortgage;
  const interest = interestPerPayment(mortgage);
  const ratePerPayment = interest / balance;
  // The annuity formula, balance = payment × (1 − (1 + rate)^−n) / rate, solved for n.
  const paymentsLeft = Math.ceil(
    -Math.log(1 - interest / regularPayment) / Math.log(1 + ratePerPayment),
  );
  const monthsLeft = Math.ceil((paymentsLeft * 12) / paymentsPerYear);
  // Counted from January of `from`'s year, which is month 0.
  const lastPaymentMonth = from.month - 1 + monthsLeft;
  return {
    year: from.year + Math.floor(lastPaymentMonth / 12),
    month: (lastPaymentMonth % 12) + 1,
  };
}
