import type { HouseholdProfile, Partner } from "@/engine/schema";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** A person's career pay, which rises with wages until their retirement date. */
export function careerPay(
  { people }: HouseholdProfile,
  partner: Partner,
  thisYear: ProjectionYear,
): number {
  if (!thisYear.inCareerJob[partner]) return 0;
  return thisYear.amount(people[partner].pay, "wages");
}
