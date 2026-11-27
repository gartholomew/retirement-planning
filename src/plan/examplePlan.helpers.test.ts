import { exampleScenario } from "@/engine";
import {
  withFacts,
  type DeepPartial,
} from "@/engine/exampleHousehold.helpers.test";
import { examplePlan } from "@/plan/examplePlan";
import type { SavedScenario, StoredPlan } from "@/plan/storedPlanSchema";

// Test helpers. A plan test names only the fields it pins, and the example household fills in the rest.

/** The example plan with these facts. */
export const examplePlanWith = (facts: DeepPartial<StoredPlan>) =>
  withFacts(examplePlan, facts);

/** The example household's scenario, saved with these facts. Its id and name are placeholders. */
export const savedScenarioWith = (facts: DeepPartial<SavedScenario>) =>
  withFacts<SavedScenario>(
    { ...exampleScenario, id: "scenario", name: "Scenario" },
    facts,
  );
