/** A person's credit amounts for one government, added up and multiplied by its credit rate. */
export function nonRefundableCreditsFrom(
  creditAmounts: Record<string, number>,
  creditRate: number,
) {
  const totalCreditAmount = Object.values(creditAmounts).reduce(
    (total, creditAmount) => total + creditAmount,
    0,
  );
  return totalCreditAmount * creditRate;
}
