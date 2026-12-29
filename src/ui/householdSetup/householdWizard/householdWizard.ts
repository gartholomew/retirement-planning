import type {
  FieldPath,
  HouseholdDraft,
  HouseholdDraftRefusalReason,
  PartnerKey,
  Refusal,
} from "@/engine";
import { refusalText } from "@/ui/householdSetup/householdWizard/refusalText";
import {
  householdDraftFields,
  householdSetupTopics,
  type HouseholdSetupTopic,
} from "@/ui/householdSetup/householdWizard/topics";

/** One of setup's steps, by its title. */
export type HouseholdSetupStep = HouseholdSetupTopic | "Review";

/** How far the household is through the wizard's steps. */
export interface HouseholdWizardProgress {
  currentStep: HouseholdSetupStep;
  /** Whether the step's missing fields are marked, as they are once "Next" is pressed and the step has a refusal. */
  areMissingFieldsMarked: boolean;
}

/** A refusal's text, and whose field it's for, or null for the household's. */
export interface FieldRefusal {
  partnerKey: PartnerKey | null;
  text: string;
}

/**
 * The wizard at this progress, with a step for each topic and then "Review": its steps, its current topic, the
 * refusals to show, and where each button leads.
 */
export function householdWizard(
  progress: HouseholdWizardProgress,
  refusals: Refusal<HouseholdDraftRefusalReason, FieldPath<HouseholdDraft>>[],
) {
  // A field can be refused twice, such as 100.5 years abroad. Its last refusal is the one shown.
  const reasonByPath = new Map(
    refusals.map(({ path, reason }) => [path, reason]),
  );
  const { currentStep } = progress;
  const currentTopic = currentStep === "Review" ? undefined : currentStep;
  const steps: HouseholdSetupStep[] = [...householdSetupTopics, "Review"];
  const currentStepIndex = steps.indexOf(currentStep);
  const refusalsIn = (topic: HouseholdSetupTopic): FieldRefusal[] =>
    householdDraftFields.flatMap((field) => {
      const reason = reasonByPath.get(field.path);
      return field.topic === topic && reason
        ? [{ partnerKey: field.partnerKey, text: refusalText(reason) }]
        : [];
    });
  const goTo = (step: HouseholdSetupStep): HouseholdWizardProgress => ({
    currentStep: step,
    areMissingFieldsMarked: false,
  });
  return {
    /** Every step in order. */
    steps,
    /** Where the current step comes among the steps, counting from 0. */
    currentStepIndex,
    /** The step "Back" goes to, or undefined on the first step. */
    previousStep: steps[currentStepIndex - 1],
    /** The current step's topic, or undefined on "Review". */
    currentTopic,
    /** The refusal's text to mark a field with, or undefined to leave it unmarked. */
    refusalTextAt: (path: FieldPath<HouseholdDraft>) => {
      const reason = reasonByPath.get(path);
      return reason &&
        (reason.kind !== "missing" || progress.areMissingFieldsMarked)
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
      // Only "Review" has no step after it.
      return isBlocked
        ? { ...progress, areMissingFieldsMarked: true }
        : goTo(steps[currentStepIndex + 1] ?? "Review");
    },
  };
}
