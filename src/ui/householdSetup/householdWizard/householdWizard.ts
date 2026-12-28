import type {
  FieldPath,
  HouseholdDraft,
  HouseholdDraftRefusalReason,
  Partner,
  Refusal,
} from "@/engine";
import { refusalText } from "@/ui/householdSetup/householdWizard/refusalText";
import {
  householdDraftFields,
  type HouseholdSetupTopic,
} from "@/ui/householdSetup/householdWizard/topics";

/** How far the household is through the wizard's steps. */
export interface HouseholdWizardProgress {
  /** The step's index among the topics. "Review" follows the last one. */
  currentStep: number;
  /** Whether the step's missing fields are marked, as they are once "Next" is pressed and the step has a refusal. */
  missingFieldsMarked: boolean;
}

/** A refusal's text, and whose field it's for, or null for the household's. */
export interface FieldRefusal {
  partner: Partner | null;
  text: string;
}

/**
 * The wizard at this progress, with a step for each of these topics and then "Review": its current topic, the refusals
 * to show, and the progress each button leads to.
 */
export function householdWizard(
  progress: HouseholdWizardProgress,
  topics: readonly HouseholdSetupTopic[],
  refusals: Refusal<HouseholdDraftRefusalReason, FieldPath<HouseholdDraft>>[],
) {
  // A field can be refused twice, such as 100.5 years abroad. Its last refusal is the one shown.
  const reasonByPath = new Map(
    refusals.map(({ path, reason }) => [path, reason]),
  );
  const currentTopic = topics[progress.currentStep];
  const refusalsIn = (topic: HouseholdSetupTopic): FieldRefusal[] =>
    householdDraftFields.flatMap((field) => {
      const reason = reasonByPath.get(field.path);
      return field.topic === topic && reason
        ? [{ partner: field.partner, text: refusalText(reason) }]
        : [];
    });
  const goTo = (step: number): HouseholdWizardProgress => ({
    currentStep: step,
    missingFieldsMarked: false,
  });
  return {
    /** The current step's topic, or undefined on "Review". */
    currentTopic,
    /** The refusal's text to mark a field with, or undefined to leave it unmarked. */
    refusalAt: (path: FieldPath<HouseholdDraft>) => {
      const reason = reasonByPath.get(path);
      return reason &&
        (reason.kind !== "missing" || progress.missingFieldsMarked)
        ? refusalText(reason)
        : undefined;
    },
    /** The last refusal of each of a topic's refused fields, marked or not, for its card on "Review". */
    refusalsIn,
    /** The progress after going straight to a step, as "Back" and "Change" do. */
    goTo,
    /**
     * The progress after "Next": the step after this one, or this one with its missing fields marked while it has a
     * refusal. "Review" has no "Next".
     */
    next: (): HouseholdWizardProgress => {
      const isBlocked =
        currentTopic !== undefined && refusalsIn(currentTopic).length > 0;
      return isBlocked
        ? { ...progress, missingFieldsMarked: true }
        : goTo(progress.currentStep + 1);
    },
  };
}
