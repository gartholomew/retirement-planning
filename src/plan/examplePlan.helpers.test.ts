import { exampleScenario } from "@/engine";
import {
  withChanges,
  type DeepPartial,
} from "@/engine/exampleHousehold.helpers.test";
import { examplePlan } from "@/plan/examplePlan";
import type { SavedScenario, StoredPlan } from "@/plan/storedPlanSchema";

// Test helpers. A plan test names only the fields it pins, and the example household fills in the rest.

/** The example plan with these changes. */
export const examplePlanWith = (changes: DeepPartial<StoredPlan>) =>
  withChanges(examplePlan, changes);

/** The example household's scenario, saved with these changes. Its id and name are placeholders. */
export const savedScenarioWith = (changes: DeepPartial<SavedScenario>) =>
  withChanges<SavedScenario>(
    { ...exampleScenario, id: "scenario", name: "Scenario" },
    changes,
  );
