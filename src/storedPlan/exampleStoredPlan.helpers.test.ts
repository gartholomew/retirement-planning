import { exampleScenario } from "@/engine";
import {
  withFacts,
  type DeepPartial,
} from "@/engine/exampleHousehold.helpers.test";
import { exampleStoredPlan } from "@/storedPlan/exampleStoredPlan";
import type {
  PassphraseKey,
  SavedScenario,
  StoredPlan,
} from "@/storedPlan/storedPlanSchema";

// Test helpers. A test of a stored plan names only the fields it pins, and the example household fills in the rest.

/** The example stored plan with these facts. */
export const exampleStoredPlanWith = (facts: DeepPartial<StoredPlan>) =>
  withFacts(exampleStoredPlan, facts);

/** The example household's scenario, saved with these facts. Its id and name are placeholders. */
export const savedScenarioWith = (facts: DeepPartial<SavedScenario>) =>
  withFacts<SavedScenario>(
    { ...exampleScenario, id: "scenario", name: "Scenario" },
    facts,
  );

/** A passphrase key of the lengths the planner derives: 32 zero bytes, with a salt of 16 zero bytes, in base64url. */
export const examplePassphraseKey: PassphraseKey = {
  key: "A".repeat(43),
  salt: "A".repeat(22),
};
