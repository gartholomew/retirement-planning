import {
  crossFieldProfileRefusals,
  type CrossFieldProfileRefusalReason,
} from "@/engine/householdProfile/crossFieldProfileRefusals";
import {
  householdProfileSchema,
  type HouseholdProfile,
} from "@/engine/householdProfile/householdProfile";
import {
  schemaRefusals,
  type Refusal,
  type SchemaRefusalReason,
} from "@/engine/refusal";
import { z } from "@/engine/zod";

/** Why the planner refuses a value in a household profile. */
export type HouseholdProfileRefusalReason =
  SchemaRefusalReason | CrossFieldProfileRefusalReason;

/** Every value the household profile schema or one of the profile's cross-field rules refuses. */
export function householdProfileRefusals(
  profile: HouseholdProfile,
): Refusal<HouseholdProfileRefusalReason>[] {
  return [
    ...schemaRefusals(
      unrefinedHouseholdProfileSchema.safeParse(profile).error?.issues ?? [],
    ),
    // The cross-field rules run even when the schema refuses a value, so a blank name doesn't hide an age refusal.
    ...crossFieldProfileRefusals(profile),
  ];
}

// The household profile schema without its refinement, so a cross-field refusal isn't returned a second time, as
// malformed.
const unrefinedHouseholdProfileSchema = z.strictObject(
  householdProfileSchema.shape,
);
