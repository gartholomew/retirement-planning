import { describe, expect, test } from "vitest";
import { cppRetirementPension } from "@/engine/benefits/cppRetirementPension";
import { ruleBook } from "@/engine/ruleBook";

// No public interface shows another start age yet.
// TODO(https://github.com/gartholomew/retirement-planning/issues/74): move these to the projection, which starts each
// person's CPP at the age their scenario sets.
describe("the start-age factor", () => {
  // Service Canada: 0.6% less for each month before 65, 36% at 60, and 0.7% more for each month after it, 42% at 70:
  // https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-benefit/when-start.html
  test.each([
    [60, 0.64],
    [64, 0.928],
    [65, 1],
    [66, 1.084],
    [70, 1.42],
  ])("at %i applies to every part", (startAge, startAgeFactor) => {
    // Earnings above the YMPE in 2024 and 2025 give the pension all three parts.
    const pensionAt = (age: number) =>
      cppRetirementPension({
        born: { year: 1961, month: 1 },
        earningsRecord: new Map(
          [2019, 2020, 2021, 2022, 2023, 2024, 2025].map((year) => [
            year,
            100_000,
          ]),
        ),
        start: { year: 2026, month: 1 },
        startAge: age,
        ruleBook: ruleBook({ inflation: () => 0, wageGrowth: () => 0 }),
      });
    const pensionAt65 = pensionAt(65);
    const pension = pensionAt(startAge);
    expect(pension.base).toBeCloseTo(pensionAt65.base * startAgeFactor, 1);
    expect(pension.firstAdditional).toBeCloseTo(
      pensionAt65.firstAdditional * startAgeFactor,
      1,
    );
    expect(pension.secondAdditional).toBeCloseTo(
      pensionAt65.secondAdditional * startAgeFactor,
      1,
    );
  });
});
