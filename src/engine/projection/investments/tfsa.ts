import {
  startAccountYear,
  type RegisteredAccountState,
  type SavingAndDrawdown,
} from "@/engine/projection/investments/accounts";
import type { ScenarioYear } from "@/engine/projection/scenarioYear";

/** Starts the year of a person's TFSA, which puts nothing on their tax return. */
export function startTfsaYear(
  { balance, contributionRoomLeft }: RegisteredAccountState,
  scenarioYear: ScenarioYear,
) {
  const contributionRoom =
    contributionRoomLeft + contributionRoomAddedIn(scenarioYear);
  const { balanceAtMidYear, finishYear } = startAccountYear({
    start: balance,
    halfYearGrowth: scenarioYear.halfYearGrowth,
  });
  return {
    usableContributionRoom: Math.max(contributionRoom, 0),
    withdrawableBalance: balanceAtMidYear,
    finishYear: ({ contributions, shortfallWithdrawal }: SavingAndDrawdown) => {
      const accountYear = finishYear({
        contributions,
        withdrawalsInOrder: [shortfallWithdrawal],
      });
      return {
        accountYear: { ...accountYear, contributionRoom },
        accountAtYearEnd: {
          balance: accountYear.end,
          // ITA s.207.01(1) "unused TFSA contribution room" B, 2026: a withdrawal is contribution room again the next
          // year. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
          contributionRoomLeft:
            contributionRoom -
            accountYear.contributions +
            accountYear.withdrawals,
        },
      };
    },
  };
}

/**
 * What 1 January adds to a person's TFSA contribution room, not counting the year before's withdrawals. $0 in a year
 * that starts after 1 January: the contribution room left at the balance date already includes it.
 */
const contributionRoomAddedIn = ({
  year,
  doesStartOn1January,
  ruleBook,
}: ScenarioYear) =>
  doesStartOn1January ? ruleBook.tfsaDollarLimitIn(year) : 0;
