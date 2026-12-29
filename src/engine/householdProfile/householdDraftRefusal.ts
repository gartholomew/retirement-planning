import type {
  FieldPath,
  HouseholdDraft,
} from "@/engine/householdProfile/householdProfile";
import type { Refusal } from "@/engine/refusal";

/** A value the planner won't accept in a household draft, by its field's path, such as `people.partnerA.born`. */
export type HouseholdDraftRefusal<Reason> = Refusal<
  Reason,
  FieldPath<HouseholdDraft>
>;

/** Join the keys down to a refused value in a household draft into its field's path. */
export function joinFieldPath<Reason>({
  path,
  reason,
}: Refusal<Reason>): HouseholdDraftRefusal<Reason> {
  // A month is one field, as in FieldPath, and no other field is named year or month, so either key is a month's part.
  const fieldKeys = ["year", "month"].includes(String(path.at(-1)))
    ? path.slice(0, -1)
    : path;
  return {
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- The draft's type rules out unknown keys and objects of the wrong shape, so only a field's value, or a month's part trimmed above, is refused.
    path: fieldKeys.join(".") as FieldPath<HouseholdDraft>,
    reason,
  };
}
