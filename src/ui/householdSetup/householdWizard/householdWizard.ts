import type { FieldPath, HouseholdDraft, Partner, Refusal } from "@/engine";
import {
  refusalText,
  type HouseholdSetupRefusalReason,
} from "@/ui/householdSetup/householdWizard/refusalText";
import {
  householdDraftFields,
  type HouseholdSetupTopic,
} from "@/ui/householdSetup/householdWizard/topics";

/** How far the household is through the wizard's steps. */
export interface HouseholdWizardProgress {
  /** The step's index among the topics. "Review" follows the last one. */
  currentStep: number;
  /** Whether "Next" was pressed while the step had a refusal, which marks its unfinished fields. */
  wasNextBlocked: boolean;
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
  refusals: Refusal<HouseholdSetupRefusalReason, FieldPath<HouseholdDraft>>[],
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
    wasNextBlocked: false,
  });
  return {
    /** The current step's topic, or undefined on "Review". */
    currentTopic,
    /** The refusal's text to mark a field with, or undefined to leave it unmarked. */
    refusalAt: (path: FieldPath<HouseholdDraft>) => {
      const reason = reasonByPath.get(path);
      return reason && (progress.wasNextBlocked || !isUnfinished(reason))
        ? refusalText(reason)
        : undefined;
    },
    /** The last refusal of each of a topic's refused fields, marked or not, for its card on "Review". */
    refusalsIn,
    /** The progress after going straight to a step, as "Back" and "Change" do. */
    goTo,
    /**
     * The progress after "Next": the step after this one, or this one with its unfinished fields marked while it has
     * a refusal. "Review" has no "Next".
     */
    next: (): HouseholdWizardProgress => {
      const isBlocked =
        currentTopic !== undefined && refusalsIn(currentTopic).length > 0;
      return isBlocked
        ? { ...progress, wasNextBlocked: true }
        : goTo(progress.currentStep + 1);
    },
  };
}

/** Whether a field only waits for the household to finish it, so it's marked once "Next" is pressed and not before. */
const isUnfinished = ({ kind }: HouseholdSetupRefusalReason) =>
  kind === "missing" || kind === "amountsNotUsed";
