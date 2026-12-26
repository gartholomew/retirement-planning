import {
  eachPartner,
  partners,
  type PerPartner,
} from "@/engine/householdProfile";
import {
  eachAccount,
  type PerAccount,
} from "@/engine/projection/investments/accounts";

/**
 * Each person's contributions from a year's surplus, in the saving order: RRSP room, the higher earned income first,
 * then non-registered, split by earned income.
 */
// TODO(https://github.com/gartholomew/retirement-planning/issues/62): shortcut: contributes to an RRSP at any age, and
// skips TFSA room; stop once the RRSP becomes a RRIF, and fill TFSA room before non-registered.
export function contributionsFor(
  surplus: number,
  earnedIncome: PerPartner<number>,
  rrspRoom: PerPartner<number>,
): PerPartner<PerAccount<number>> {
  const contributions = eachPartner(() => eachAccount(() => 0));
  let leftToSave = surplus;
  for (const partner of higherEarnedIncomeFirst(earnedIncome)) {
    const contribution = Math.min(leftToSave, rrspRoom[partner]);
    contributions[partner].rrsp = contribution;
    leftToSave -= contribution;
  }
  if (leftToSave > 0)
    for (const partner of partners)
      contributions[partner].nonRegistered =
        (leftToSave * earnedIncome[partner]) /
        (earnedIncome.first + earnedIncome.second);
  return contributions;
}

const higherEarnedIncomeFirst = (earnedIncome: PerPartner<number>) =>
  partners.toSorted((one, other) => earnedIncome[other] - earnedIncome[one]);
