import { describe, expect, test } from "vitest";
import {
  exampleHouseholdProfile,
  exampleScenario,
} from "@/engine/exampleHousehold";
import { runScenario } from "@/engine/projection/runScenario";

// The engine's own figures, committed to detect change, not as evidence of correctness. A change to one fails this
// test until the figure is updated, with the reason in its pull request.
describe("the example household's projection", () => {
  test("comes to its committed figures, to the cent", () => {
    const { yearMoneyRunsOut, lowestPoint, whatsLeft } = runScenario(
      exampleHouseholdProfile,
      exampleScenario,
    );
    expect(yearMoneyRunsOut).toBeNull();
    expect(lowestPoint?.year).toBe(2050);
    expect(lowestPoint?.amount).toBeCloseTo(3_975_830.79);
    expect(whatsLeft.amount).toBeCloseTo(6_535_785.82);
    expect(whatsLeft.rrsp).toBeCloseTo(1_117_269.51);
  });
});
