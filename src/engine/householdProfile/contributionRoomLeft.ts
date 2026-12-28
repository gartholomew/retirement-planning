import type { RegisteredAccountDraft } from "@/engine/householdProfile/householdProfile";

// The law this leaves out affects someone who has contributed more than their contribution room. Two things happen to the
// excess, 2026:
// - It takes up contribution room they get later, so a later year's contribution room here is too high by up to the
//   excess. ITA s.207.01(1) "unused TFSA contribution room" and s.146(1) "unused RRSP deduction room":
//   https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
//   https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
// - It's taxed 1% for each month it stays in the account, at most 12% of it in a year. For someone who turned 18 in an
//   earlier year, the first $2,000 above RRSP contribution room isn't taxed. ITA s.207.02, s.204.1(2.1) and s.204.2(1.1):
//   https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.02.html
//   https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-204.1.html
//   https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-204.2.html
/**
 * What a person can still contribute to an RRSP or TFSA at the balance date. A blank amount counts as $0. Someone who
 * has contributed more than their contribution room has $0 left.
 */
export const contributionRoomLeftIn = ({
  statedContributionRoom,
  uncountedContributions,
}: RegisteredAccountDraft) =>
  Math.max((statedContributionRoom ?? 0) - (uncountedContributions ?? 0), 0);
