import {
  eachPartner,
  partners,
  type PerPartner,
} from "@/engine/householdProfile";
import type { RoomByAccount } from "@/engine/projection/contributionRoom";
import {
  eachAccount,
  type PerAccount,
} from "@/engine/projection/investments/accounts";

/**
 * Each person's contributions from a year's surplus, in the saving order: RRSP room, the higher earned income first,
 * then TFSA room, split evenly until one person's is full, then non-registered, split by each person's
 * income.
 */
export function contributionsFor({
  surplus,
  earnedIncome,
  income,
  usableRoom,
}: {
  surplus: number;
  earnedIncome: PerPartner<number>;
  /** Each person's earned income and RRIF minimum. */
  income: PerPartner<number>;
  /** Room each person can contribute to. */
  usableRoom: PerPartner<RoomByAccount>;
}): PerPartner<PerAccount<number>> {
  const contributions = eachPartner(() => eachAccount(() => 0));
  let leftToSave = surplus;
  for (const partner of higherEarnedIncomeFirst(earnedIncome)) {
    const contribution = Math.min(leftToSave, usableRoom[partner].rrsp);
    contributions[partner].rrsp = contribution;
    leftToSave -= contribution;
  }
  // Half each, or more for one person once the other's TFSA room is full.
  const largerTfsaShare = Math.max(
    leftToSave / 2,
    leftToSave - Math.min(usableRoom.first.tfsa, usableRoom.second.tfsa),
  );
  for (const partner of partners)
    contributions[partner].tfsa = Math.min(
      largerTfsaShare,
      usableRoom[partner].tfsa,
    );
  // Subtracting the TFSA room, not the TFSA contributions, keeps their rounding from leaving a stray fraction of a cent.
  const leftForNonRegistered = Math.max(
    leftToSave - (usableRoom.first.tfsa + usableRoom.second.tfsa),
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
