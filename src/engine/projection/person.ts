import type { HouseholdProfile, Partner } from "@/engine/householdProfile";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** A person's career pay, which rises with wages until their retirement date. */
export function careerPay(
  { people }: HouseholdProfile,
  partner: Partner,
  projectionYear: ProjectionYear,
): number {
  if (!projectionYear.inCareerJob[partner]) return 0;
  return projectionYear.amount(people[partner].pay, "wages");
}
