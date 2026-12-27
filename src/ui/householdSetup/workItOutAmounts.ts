import type { FieldPath, HouseholdDraft, Refusal } from "@/engine";
import type { HouseholdSetupRefusalReason } from "@/ui/householdSetup/householdWizard";

/** The amounts typed in an open "Work it out", each null while blank. */
export interface WorkItOutAmounts {
  statedContributionRoom: number | null;
  contributedSince: number | null;
}

/** What a form gets to show and change the "Work it out" of each field, by the field's path. */
export interface WorkItOutProps<Path> {
  /** The amounts in the field's "Work it out", or undefined while it's closed. */
  workItOutAmountsAt: (path: Path) => WorkItOutAmounts | undefined;
  /** Opens the field's "Work it out" or changes its amounts, or closes it if they're undefined. */
  onWorkItOutAmountsChange: (
    path: Path,
    amounts: WorkItOutAmounts | undefined,
  ) => void;
}

/** The amounts in every open "Work it out", by the path of the field it works out. */
export type WorkItOutAmountsByPath = ReadonlyMap<
  FieldPath<HouseholdDraft>,
  WorkItOutAmounts
>;

/** A refusal for each field whose "Work it out" is open with an amount typed. Pressing "Use" or closing "Work it out" removes the refusal. */
export const amountsNotUsedRefusals = (
  amountsByPath: WorkItOutAmountsByPath,
): Refusal<HouseholdSetupRefusalReason, FieldPath<HouseholdDraft>>[] =>
  [...amountsByPath]
    .filter(
      ([, { statedContributionRoom, contributedSince }]) =>
        statedContributionRoom !== null || contributedSince !== null,
    )
    .map(([path]) => ({ path, reason: { kind: "amountsNotUsed" } }));
