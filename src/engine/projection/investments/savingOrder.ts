import {
  eachPartner,
  partnerKeys,
  type PerPartner,
} from "@/engine/householdProfile";
import {
  eachAccount,
  type PerAccount,
} from "@/engine/projection/investments/accounts";

/**
 * Each person's contributions from a year's surplus, in the saving order:
 *
 * 1. RRSP contribution room, the higher pay first
 * 2. TFSA contribution room, split evenly until one person's is full
 * 3. non-registered, split by each person's cash income and RRIF minimum
 */
export function contributionsFor({
  surplus,
  pay,
  cashIncomeAndRrifMinimum,
  usableContributionRoom,
}: {
  surplus: number;
  pay: PerPartner<number>;
  cashIncomeAndRrifMinimum: PerPartner<number>;
  /** $0 for the RRSP of anyone with a RRIF. */
  usableContributionRoom: PerPartner<ContributionRoomByAccount>;
}): PerPartner<PerAccount<number>> {
  const contributions = eachPartner(() => eachAccount(() => 0));
  let leftToSave = surplus;
  for (const partnerKey of higherPayFirst(pay)) {
    const contribution = Math.min(
      leftToSave,
      usableContributionRoom[partnerKey].rrsp,
    );
    contributions[partnerKey].rrsp = contribution;
    leftToSave -= contribution;
  }
  // Half each, or more for one person once the other's TFSA contribution room is full.
  const largerTfsaShare = Math.max(
    leftToSave / 2,
    leftToSave -
      Math.min(
        usableContributionRoom.partnerA.tfsa,
        usableContributionRoom.partnerB.tfsa,
      ),
  );
  for (const partnerKey of partnerKeys)
    contributions[partnerKey].tfsa = Math.min(
      largerTfsaShare,
      usableContributionRoom[partnerKey].tfsa,
    );
  // Subtracting the TFSA contribution room, not the TFSA contributions, keeps their rounding from leaving a stray
  // fraction of a cent.
  const leftForNonRegistered = Math.max(
    leftToSave -
      (usableContributionRoom.partnerA.tfsa +
        usableContributionRoom.partnerB.tfsa),
    0,
  );
  if (leftForNonRegistered > 0)
    for (const partnerKey of partnerKeys) {
      const nonRegisteredShare =
        cashIncomeAndRrifMinimum[partnerKey] /
        (cashIncomeAndRrifMinimum.partnerA + cashIncomeAndRrifMinimum.partnerB);
      contributions[partnerKey].nonRegistered =
        leftForNonRegistered * nonRegisteredShare;
    }
  return contributions;
}

/** Dollars of a person's contribution room in their RRSP and in their TFSA. */
interface ContributionRoomByAccount {
  rrsp: number;
  tfsa: number;
}

/** Both partner keys, the higher pay first. */
const higherPayFirst = (pay: PerPartner<number>) =>
  partnerKeys.toSorted((oneKey, otherKey) => pay[otherKey] - pay[oneKey]);
