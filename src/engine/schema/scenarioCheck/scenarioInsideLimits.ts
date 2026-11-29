import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import type { Scenario } from "@/engine/schema/scenario";
import { assumptionsInsideLimits } from "@/engine/schema/scenarioCheck/assumptions";
import type {
  KnockOnChange,
  KnockOnChangeRecorder,
} from "@/engine/schema/scenarioCheck/knockOnChanges";
import { leversInsideLimits } from "@/engine/schema/scenarioCheck/levers";
import { scenarioLimits } from "@/engine/schema/scenarioCheck/scenarioLimits";

/** The scenario with its levers and assumptions inside their scenario limits, and the knock-on changes that took. */
export function scenarioInsideLimits<S extends Scenario>(
  profile: HouseholdProfile,
  scenario: S,
): { scenario: S; knockOnChanges: KnockOnChange[] } {
  const knockOnChanges: KnockOnChange[] = [];
  const recorder: KnockOnChangeRecorder = {
    moved: (path, from, to) => {
      if (from !== to) knockOnChanges.push({ path, from, to });
      return to;
    },
  };
  const limits = scenarioLimits(profile, scenario);
  return {
    scenario: {
      ...scenario,
      ...leversInsideLimits(profile, scenario, limits, recorder),
      assumptions: assumptionsInsideLimits(
        scenario.assumptions,
        limits.assumptions,
        recorder,
      ),
    },
    knockOnChanges,
  };
}
