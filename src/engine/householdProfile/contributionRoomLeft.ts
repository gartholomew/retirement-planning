import type { RegisteredAccountDraft } from "@/engine/householdProfile/householdProfile";

// Left out, 2026: someone who has contributed more than their contribution room is taxed 1% of the excess for each month
// it stays in the account, at most 12% of it in a year. For someone who turned 18 in an earlier year, the first $2,000
// above RRSP contribution room isn't taxed. ITA s.207.02, s.204.1(2.1) and s.204.2(1.1):
// https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.02.html
// https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-204.1.html
// https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-204.2.html
/**
 * What a person can still contribute to an RRSP or TFSA at the balance date. A blank amount counts as $0. It's below $0
 * for someone who has contributed more than their contribution room.
 */
export const contributionRoomLeftIn = ({
  statedContributionRoom,
  uncountedContributions,
}: RegisteredAccountDraft) =>
  // Contribution room can be below $0, and later additions start from there. ITA s.146(1) "unused RRSP deduction room"
  // and s.207.01(1) "unused TFSA contribution room", 2026:
  // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
  // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
  (statedContributionRoom ?? 0) - (uncountedContributions ?? 0);
