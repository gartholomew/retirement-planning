import { eachPartner, type PerPartner } from "@/engine/schema";
import { eachAccount, type PerAccount } from "@/engine/projection/accounts";

/** Each person's contributions from a year's surplus. */
export function contributionsFor(
  surplus: number,
  pay: PerPartner<number>,
): PerPartner<PerAccount<number>> {
  const totalPay = pay.first + pay.second;
  // shortcut: a surplus goes to non-registered, split by pay; replace with the saving order once room is tracked.
  return eachPartner((partner) => ({
    ...noFlows,
    nonRegistered: surplus > 0 ? (surplus * pay[partner]) / totalPay : 0,
  }));
}

const noFlows = eachAccount(() => 0);
