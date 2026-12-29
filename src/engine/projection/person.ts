import type { HouseholdProfile, PartnerKey } from "@/engine/householdProfile";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** A person's career pay, which rises with wages until their retirement date. */
export function careerPay(
  { people }: HouseholdProfile,
  partnerKey: PartnerKey,
  projectionYear: Pick<ProjectionYear, "inCareerJob" | "amount">,
): number {
  if (!projectionYear.inCareerJob[partnerKey]) return 0;
  return projectionYear.amount(people[partnerKey].pay, "wages");
}
