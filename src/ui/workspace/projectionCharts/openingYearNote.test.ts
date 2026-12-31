import { describe, expect, test } from "vitest";
import { openingYearNote } from "@/ui/workspace/projectionCharts/openingYearNote";

describe("the opening year's note", () => {
  test.each([
    { months: 11, note: "2026 covers February to December." },
    { months: 2, note: "2026 covers November to December." },
    { months: 1, note: "2026 covers December only." },
  ])("names the months of an opening year of $months", ({ months, note }) => {
    expect(openingYearNote({ year: 2026, months })).toBe(note);
  });

  test("is left out for an opening year of 12 months", () => {
    expect(openingYearNote({ year: 2027, months: 12 })).toBeUndefined();
  });
});
