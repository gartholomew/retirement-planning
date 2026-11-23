import { expect, test } from "vitest";
import { fcacExampleMortgage } from "@/engine/exampleHousehold.helpers.test";
import { payoffMonth } from "@/engine/mortgage";

test("FCAC's worked example is paid off by its 300th monthly payment", () => {
  // 300 months on from September 2026.
  expect(payoffMonth(fcacExampleMortgage, { year: 2026, month: 9 })).toEqual({
    year: 2051,
    month: 9,
  });
});
