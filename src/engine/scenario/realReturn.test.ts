import { describe, expect, test } from "vitest";
import { realReturn } from "@/engine/scenario";

describe("the real return", () => {
  test("is the investment return's growth divided by the price rise", () => {
    // 1.048 ÷ 1.021 − 1 is 2.6445%. Taking inflation away from the return, 4.8% − 2.1%, would give 2.7%.
    expect(realReturn(0.048, 0.021)).toBeCloseTo(0.026445, 6);
  });
});
