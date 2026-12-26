import {
  eachPartner,
  partners,
  type HouseholdProfile,
  type Person,
  type PerPartner,
} from "@/engine/householdProfile";
import type { RoomByAccount } from "@/engine/projection/contributionRoom";
import {
  accountYear,
  eachAccount,
  balanceAtMidYear,
  type AccountKind,
  type AccountYears,
} from "@/engine/projection/investments/accounts";
import { shortfallDrawdown } from "@/engine/projection/investments/drawdown";
import { contributionsFor } from "@/engine/projection/investments/savingOrder";
import type { ProjectionYear } from "@/engine/projection/projectionYear";

/** What each person's accounts hold, and the room left in their RRSPs and TFSAs. */
export type Investments = PerPartner<{
  rrsp: Person["rrsp"];
  tfsa: Person["tfsa"];
  nonRegistered: Pick<Person["nonRegistered"], "balance">;
}>;

/** The investments at the balance date. */
export const openingInvestments = ({ people }: HouseholdProfile): Investments =>
  eachPartner((partner) => {
    const { rrsp, tfsa, nonRegistered } = people[partner];
    return { rrsp, tfsa, nonRegistered };
  });

/** Each person's RRIF minimum in a projection year. $0 while it's still an RRSP. */
export const rrifMinimumsOf = (
  investments: Investments,
  { rrifMinimumShare }: ProjectionYear,
) =>
  eachPartner(
    (partner) =>
      investments[partner].rrsp.balance * (rrifMinimumShare[partner] ?? 0),
  );

/**
 * A year's RRIF minimums and net cash moved through the investments: each person's year for each account, how much of
 * the shortfall the investments can't pay, and what they hold at the year's end.
 */
export function investmentsYear(
  investments: Investments,
  { earnedIncome, income, rrifMinimum, netCash }: YearCash,
  { halfYearGrowth, roomAdded, rrifMinimumShare }: ProjectionYear,
): {
  accountYears: PerPartner<AccountYears>;
  shortfallLeft: number;
  endInvestments: Investments;
} {
  const surplus = Math.max(netCash, 0);
  const shortfall = Math.max(-netCash, 0);
  const room = eachPartner((partner) => ({
    rrsp: investments[partner].rrsp.roomLeft + roomAdded[partner].rrsp,
    tfsa: investments[partner].tfsa.roomLeft + roomAdded[partner].tfsa,
  }));
  const contributions = contributionsFor({
    surplus,
    earnedIncome,
    income,
    usableRoom: usableRoomOf(room, rrifMinimumShare),
  });
  const { shortfallWithdrawals, shortfallLeft } = shortfallDrawdown(
    shortfall,
    balancesAfterRrifMinimums(investments, rrifMinimum, halfYearGrowth),
  );
  // TODO(https://github.com/gartholomew/retirement-planning/issues/67): shortcut: grows a non-registered account like
  // an RRSP or TFSA, so its book value and the share of its growth taxed as interest are ignored; tax that share each
  // year, and the rest as a capital gain on withdrawal.
  const accountYears = eachPartner((partner) => {
    const personAccountYears = eachAccount((kind) =>
      accountYear({
        start: investments[partner][kind].balance,
        rrifMinimum: rrifMinimumFrom(kind, rrifMinimum[partner]),
        contributions: contributions[partner][kind],
        shortfallWithdrawal: shortfallWithdrawals[partner][kind],
        halfYearGrowth,
      }),
    );
    return {
      ...personAccountYears,
      rrsp: { ...personAccountYears.rrsp, room: room[partner].rrsp },
      tfsa: { ...personAccountYears.tfsa, room: room[partner].tfsa },
    };
  });
  return {
    accountYears,
    shortfallLeft,
    endInvestments: eachPartner((partner) =>
      endAccounts(accountYears[partner]),
    ),
  };
}

/** What every account of both partners holds. */
export const investmentsTotal = (investments: Investments) =>
  total(
    partners.flatMap((partner) =>
      Object.values(investments[partner]).map(({ balance }) => balance),
    ),
  );

/** What both partners' RRSPs or RRIFs hold. */
export const rrspTotal = (investments: Investments) =>
  total(partners.map((partner) => investments[partner].rrsp.balance));

/** What every account of both partners holds at the end of a household year. */
export const endInvestmentsTotal = (people: PerPartner<AccountYears>) =>
  investmentsTotal(eachPartner((partner) => endAccounts(people[partner])));

/** What a person's accounts hold at the end of a year, and the room left for the next year. */
const endAccounts = ({ rrsp, tfsa, nonRegistered }: AccountYears) => ({
  rrsp: { balance: rrsp.end, roomLeft: rrsp.room - rrsp.contributions },
  tfsa: {
    balance: tfsa.end,
    // ITA s.207.01(1) "unused TFSA contribution room" B, 2026: a withdrawal is room again the next year.
    // https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
    roomLeft: tfsa.room - tfsa.contributions + tfsa.withdrawals,
  },
  nonRegistered: { balance: nonRegistered.end },
});

/** The money a year brings to the investments, or asks of them. */
interface YearCash {
  earnedIncome: PerPartner<number>;
  /** Each person's earned income and RRIF minimum. */
  income: PerPartner<number>;
  rrifMinimum: PerPartner<number>;
  netCash: number;
}

/** The room each person can contribute to. A RRIF takes no contributions, so its owner can't use their RRSP room. */
const usableRoomOf = (
  room: PerPartner<RoomByAccount>,
  rrifMinimumShare: ProjectionYear["rrifMinimumShare"],
): PerPartner<RoomByAccount> =>
  eachPartner((partner) => ({
    rrsp: rrifMinimumShare[partner] === null ? room[partner].rrsp : 0,
    tfsa: room[partner].tfsa,
  }));

/** What each account holds halfway through the year, once each RRIF has paid its minimum. */
const balancesAfterRrifMinimums = (
  investments: Investments,
  rrifMinimum: PerPartner<number>,
  halfYearGrowth: number,
) =>
  eachPartner((partner) =>
    eachAccount(
      (kind) =>
        balanceAtMidYear(investments[partner][kind].balance, halfYearGrowth) -
        rrifMinimumFrom(kind, rrifMinimum[partner]),
    ),
  );

/** The part of a person's RRIF minimum that this kind of account pays: all of it from the RRIF. */
const rrifMinimumFrom = (kind: AccountKind, rrifMinimum: number) =>
  kind === "rrsp" ? rrifMinimum : 0;

const total = (amounts: number[]) =>
  amounts.reduce((sum, amount) => sum + amount, 0);
