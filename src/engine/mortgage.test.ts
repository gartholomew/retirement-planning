import { expect, test } from "vitest";
import { payoffMonth } from "@/engine/mortgage";

test("FCAC's worked example is paid off by its 300th monthly payment", () => {
  // FCAC: $300,000 at 2.50% over 25 years is $1,343.90 a month.
  const mortgage = {
    balance: 300_000,
    rate: 0.025,
    regularPayment: 1_343.9,
    paymentsPerYear: 12,
  } as const;
  expect(payoffMonth(mortgage, { year: 2026, month: 9 })).toEqual({
    year: 2051,
    month: 9,
  });
});
