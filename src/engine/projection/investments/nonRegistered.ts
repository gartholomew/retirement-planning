import {
  startAccountYear,
  type AccountState,
  type SavingAndDrawdown,
} from "@/engine/projection/investments/accounts";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** Starts the year of a person's non-registered account. */
// TODO(https://github.com/gartholomew/retirement-planning/issues/67): shortcut: grows a non-registered account like an
// RRSP or TFSA, so its book value and the share of its growth taxed as interest are ignored; tax that share each year,
// and the rest as a capital gain on withdrawal.
export function startNonRegisteredYear(
  { balance }: AccountState,
  { halfYearGrowth }: ProjectionYear,
) {
  const { balanceAtMidYear, finishYear } = startAccountYear({
    start: balance,
    halfYearGrowth,
  });
  return {
    withdrawableBalance: balanceAtMidYear,
    finishYear: ({ contributions, shortfallWithdrawal }: SavingAndDrawdown) => {
      const accountYear = finishYear({
        contributions,
        withdrawalsInOrder: [shortfallWithdrawal],
      });
      return { accountYear, accountAtYearEnd: { balance: accountYear.end } };
    },
  };
}
