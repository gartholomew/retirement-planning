import { exampleScenario } from "@/engine";
import {
  withFacts,
  type DeepPartial,
} from "@/engine/exampleHousehold.helpers.test";
import { exampleStoredPlan } from "@/storedPlan/exampleStoredPlan";
import type { SavedScenario, StoredPlan } from "@/storedPlan/storedPlanSchema";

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
