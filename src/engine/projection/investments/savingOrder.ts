import {
  eachPartner,
  partners,
  type PerPartner,
} from "@/engine/householdProfile";
import type { ContributionRoomByAccount } from "@/engine/projection/contributionRoom";
import {
  eachAccount,
  type PerAccount,
} from "@/engine/projection/investments/accounts";

/**
 * Each person's contributions from a year's surplus, in the saving order:
 *
 * 1. RRSP contribution room, the higher earned income first
 * 2. TFSA contribution room, split evenly until one person's is full
 * 3. non-registered, split by each person's income
 */
export function contributionsFor({
  surplus,
  earnedIncome,
  income,
  usableContributionRoom,
}: {
  surplus: number;
  earnedIncome: PerPartner<number>;
  /** Each person's earned income and RRIF minimum. */
  income: PerPartner<number>;
  /** $0 for the RRSP of anyone with a RRIF. */
  usableContributionRoom: PerPartner<ContributionRoomByAccount>;
}): PerPartner<PerAccount<number>> {
  const contributions = eachPartner(() => eachAccount(() => 0));
  let leftToSave = surplus;
  for (const partner of higherEarnedIncomeFirst(earnedIncome)) {
    const contribution = Math.min(
      leftToSave,
      usableContributionRoom[partner].rrsp,
    );
    contributions[partner].rrsp = contribution;
    leftToSave -= contribution;
  }
  // Half each, or more for one person once the other's TFSA contribution room is full.
  const largerTfsaShare = Math.max(
    leftToSave / 2,
    leftToSave -
      Math.min(
        usableContributionRoom.first.tfsa,
        usableContributionRoom.second.tfsa,
      ),
  );
  for (const partner of partners)
    contributions[partner].tfsa = Math.min(
      largerTfsaShare,
      usableContributionRoom[partner].tfsa,
    );
  // Subtracting the TFSA contribution room, not the TFSA contributions, keeps their rounding from leaving a stray
  // fraction of a cent.
  const leftForNonRegistered = Math.max(
    leftToSave -
      (usableContributionRoom.first.tfsa + usableContributionRoom.second.tfsa),
    0,
  );
  if (leftForNonRegistered > 0)
    for (const partner of partners) {
      const shareOfIncome = income[partner] / (income.first + income.second);
      contributions[partner].nonRegistered =
        leftForNonRegistered * shareOfIncome;
    }
  return contributions;
}

/** The partners, the one with the higher earned income first. */
const higherEarnedIncomeFirst = (earnedIncome: PerPartner<number>) =>
  partners.toSorted((one, other) => earnedIncome[other] - earnedIncome[one]);
