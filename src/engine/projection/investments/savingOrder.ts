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
 * then TFSA room, split evenly until one person's is full, then non-registered, split by earned income.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: contributes to an RRSP at any age; stop
// once it becomes a RRIF.
export function contributionsFor(
  surplus: number,
  earnedIncome: PerPartner<number>,
  room: PerPartner<RoomByAccount>,
): PerPartner<PerAccount<number>> {
  const contributions = eachPartner(() => eachAccount(() => 0));
  let leftToSave = surplus;
  for (const partner of higherEarnedIncomeFirst(earnedIncome)) {
    const contribution = Math.min(leftToSave, room[partner].rrsp);
    contributions[partner].rrsp = contribution;
    leftToSave -= contribution;
  }
  // Half each, or more for one person once the other's TFSA room is full.
  const largerTfsaShare = Math.max(
    leftToSave / 2,
    leftToSave - Math.min(room.first.tfsa, room.second.tfsa),
  );
  for (const partner of partners)
    contributions[partner].tfsa = Math.min(largerTfsaShare, room[partner].tfsa);
  // Subtracting the TFSA room, not the TFSA contributions, keeps their rounding from leaving a stray fraction of a cent.
  const leftForNonRegistered = Math.max(
    leftToSave - (room.first.tfsa + room.second.tfsa),
    0,
  );
  if (leftForNonRegistered > 0)
    for (const partner of partners)
      contributions[partner].nonRegistered =
        (leftForNonRegistered * earnedIncome[partner]) /
        (earnedIncome.first + earnedIncome.second);
  return contributions;
}

/** The partners, the one with the higher earned income first. */
const higherEarnedIncomeFirst = (earnedIncome: PerPartner<number>) =>
  partners.toSorted((one, other) => earnedIncome[other] - earnedIncome[one]);
