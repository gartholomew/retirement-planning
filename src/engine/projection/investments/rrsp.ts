import { ageAt, yearlyAmountOverMonths } from "@/engine/dates";
import {
  startAccountYear,
  type RegisteredAccountState,
  type SavingAndDrawdown,
} from "@/engine/projection/investments/accounts";
import type {
  AccountOwner,
  ProjectionYear,
} from "@/engine/projection/projectionYear";

/** Starts the year of a person's RRSP, or of the RRIF it becomes. */
export function startRrspYear(
  { balance, contributionRoomLeft }: RegisteredAccountState,
  owner: AccountOwner,
  projectionYear: ProjectionYear,
) {
  const conversionYear = rrifConversionYear(owner);
  const rrifMinimum = rrifMinimumIn(
    projectionYear,
    owner,
    conversionYear,
    balance,
  );
  const contributionRoom =
    contributionRoomLeft + contributionRoomAddedIn(projectionYear, owner);
  const { balanceAtMidYear, finishYear } = startAccountYear({
    start: balance,
    halfYearGrowth: projectionYear.halfYearGrowth,
  });
  return {
    rrifMinimum,
    // ITA s.146.3(2)(f), 2026: a RRIF takes transfers from other plans, but no contributions.
    // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.3.html
    usableContributionRoom:
      projectionYear.year >= conversionYear ? 0 : contributionRoom,
    /** The most a shortfall can take: what the account holds halfway through the year, less the RRIF minimum. */
    withdrawableBalance: balanceAtMidYear - rrifMinimum,
    finishYear: ({ contributions, shortfallWithdrawal }: SavingAndDrawdown) => {
      const accountYear = finishYear({
        contributions,
        // The RRIF minimum comes first, as in the withdrawable balance, so a shortfall that takes all of that balance
        // leaves exactly $0.
        withdrawalsInOrder: [rrifMinimum, shortfallWithdrawal],
      });
      return {
        accountYear: { ...accountYear, contributionRoom },
        accountAtYearEnd: {
          balance: accountYear.end,
          contributionRoomLeft: contributionRoom - accountYear.contributions,
        },
      };
    },
  };
}

/**
 * The year a person's RRSP becomes a RRIF, on 1 January: the year they turn 65 or reach their retirement date,
 * whichever is later, and no later than the year they turn 71. Someone already retired has no retirement date still to
 * reach, so their RRSP becomes a RRIF in the year they turn 65.
 */
function rrifConversionYear({ born, retirementYear }: AccountOwner) {
  // ITA s.118(7) "pension income", 2026: from 65, what a RRIF pays counts for the pension income amount, and what an
  // RRSP pays doesn't: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
  const yearTurning65 = born.year + 65;
  // ITA s.146(2)(b.4), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
  const yearTurning71 = born.year + 71;
  if (retirementYear === null) return yearTurning65;
  // Waiting for the retirement date keeps RRIF minimums from adding to career pay.
  const yearRetiredAndTurned65 = Math.max(yearTurning65, retirementYear);
  return Math.min(yearRetiredAndTurned65, yearTurning71);
}

/**
 * A person's RRIF minimum in a projection year, from what their RRIF holds as the year starts. $0 until the year after
 * the RRIF conversion. It's scaled to the year's months, like every yearly amount in a short opening year.
 */
function rrifMinimumIn(
  { year, months, ruleBook }: ProjectionYear,
  { born }: AccountOwner,
  conversionYear: number,
  startBalance: number,
) {
  // ITA s.146.3(1) "minimum amount", 2026: none in the year the RRIF starts, then its value at the start of the year
  // times the RRIF factor.
  if (year <= conversionYear) return 0;
  const ageAtStartOfYear = ageAt(born, { year: year - 1, month: 12 });
  const yearlyMinimum =
    startBalance * ruleBook.rrifFactorIn(year)(ageAtStartOfYear);
  return yearlyAmountOverMonths(yearlyMinimum, months);
}

/**
 * What 1 January adds to a person's RRSP contribution room: 18% of their pay the year before, up to the year's RRSP
 * dollar limit. $0 in a year that starts after 1 January: the contribution room left at the balance date is taken as
 * already including it.
 */
function contributionRoomAddedIn(
  { year, doesStartOn1January, ruleBook }: ProjectionYear,
  { payYearBefore }: AccountOwner,
) {
  if (!doesStartOn1January) return 0;
  // ITA s.146(1) "RRSP deduction limit", 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
  return Math.min(0.18 * payYearBefore, ruleBook.rrspDollarLimitIn(year));
}
