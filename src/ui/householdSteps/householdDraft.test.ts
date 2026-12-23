import { describe, expect, test } from "vitest";
import { householdDraftCheck, type HouseholdDraft } from "@/engine";
import { withFacts } from "@/engine/exampleHousehold.helpers.test";
import { blankDraft, refusalsOf } from "@/ui/householdSteps/householdDraft";

const december2026 = { year: 2026, month: 12 };

// Both people named, born, working and paid, and the spending entered.
const filledDraft = validDraft(
  withFacts(blankDraft, {
    people: {
      first: { name: "Alex", born: { year: 1980, month: 3 }, pay: 80_000 },
      second: { name: "Sam", born: { year: 1982, month: 8 }, pay: 60_000 },
    },
    spendingWhileWorking: 50_000,
  }),
);

// TODO(https://github.com/gartholomew/retirement-planning/issues/88): shortcut: calls `refusalsOf`, which only the household steps can import; test it through the interface of the module that takes over the steps' logic.
describe("a household draft's refusals", () => {
  test("mark a missing field as missing", () => {
    expect(
      refusalsOf(
        withFacts(filledDraft, { people: { first: { name: "" } } }),
        december2026,
      ),
    ).toEqual(
      new Map([
        [
          "people.first.name",
          { text: "Enter a first name or nickname", isMissing: true },
        ],
      ]),
    );
  });

  test("mark any other refusal as it's typed", () => {
    expect(
      refusalsOf(
        withFacts(filledDraft, { spendingWhileWorking: -1 }),
        december2026,
      ),
    ).toEqual(
      new Map([
        ["spendingWhileWorking", { text: "At least 0", isMissing: false }],
      ]),
    );
  });
});

/** The draft, which must pass the check at December 2026. */
function validDraft(draft: HouseholdDraft) {
  const { refusals } = householdDraftCheck(draft, december2026);
  if (refusals.length > 0)
    throw new Error(
      `The household draft has refusals: ${JSON.stringify(refusals)}`,
    );
  return draft;
}
