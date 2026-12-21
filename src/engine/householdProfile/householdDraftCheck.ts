import type { YearMonth } from "@/engine/dates";
import {
  enteredValueRefusals,
  type EnteredValueRefusalReason,
} from "@/engine/householdProfile/enteredValueRefusals";
import type { HouseholdDraftRefusal } from "@/engine/householdProfile/householdDraftRefusal";
import type {
  HouseholdDraft,
  HouseholdProfile,
} from "@/engine/householdProfile/householdProfile";
import {
  resolveBlanks,
  type MissingFieldRefusalReason,
} from "@/engine/householdProfile/resolveBlanks";

/** A household draft's refusals, beside the household profile it describes. */
export interface HouseholdDraftCheckResult {
  refusals: HouseholdDraftRefusal<HouseholdDraftRefusalReason>[];
  /** null whenever there's a refusal. */
  householdProfile: HouseholdProfile | null;
}

/** Why the planner refuses a value in a household draft. */
export type HouseholdDraftRefusalReason =
  EnteredValueRefusalReason | MissingFieldRefusalReason;

/**
 * The draft's refusals: each value the planner refuses, and each blank field it needs before results. When the draft
 * has no refusals, the check also gives the household profile it describes, at the balance date.
 */
export function householdDraftCheck(
  draft: HouseholdDraft,
  balanceDate: YearMonth,
): HouseholdDraftCheckResult {
  const { missingFieldRefusals, householdProfile } = resolveBlanks(draft);
  const refusals = [
    ...missingFieldRefusals,
    ...enteredValueRefusals(draft, balanceDate),
  ];
  return {
    refusals,
    householdProfile:
      householdProfile && refusals.length === 0
        ? { ...householdProfile, balanceDate }
        : null,
  };
}
