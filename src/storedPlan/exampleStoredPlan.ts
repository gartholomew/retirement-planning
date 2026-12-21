import { exampleHouseholdProfile, exampleScenario } from "@/engine";
import { storedPlanOf } from "@/storedPlan/newStoredPlan";

/** The fictional example household as a stored plan. It's explored in memory and never written to local storage. */
export const exampleStoredPlan = storedPlanOf(exampleHouseholdProfile, {
  id: "example",
  name: "Retire at 65",
  ...exampleScenario,
});
