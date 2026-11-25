import {
  eachPartner,
  openingYearOf,
  partners,
  type HouseholdProfile,
  type PerPartner,
  type Scenario,
  type YearMonth,
} from "@/engine/schema";

/** A scenario projected year by year, and what it comes to. */
export interface Projection {
  years: ProjectionYear[];
  /**
   * The first year with a shortfall bigger than the investments hold. null when the money lasts: the investments
   * never reach $0 before the last death.
   */
  yearMoneyRunsOut: number | null;
  /**
   * The smallest the investments are, in today's dollars, at the end of a year from the first retirement date's to
   * the last death's. null when there's no such year, as when the last death comes before the first retirement date.
   */
  lowestPoint: { amount: number; year: number } | null;
  /** The investments at the last death, in today's dollars, and the part of them in RRSPs and RRIFs. */
  whatsLeft: { amount: number; rrsp: number };
}

/** One year of a projection. Amounts are in future dollars. */
export interface ProjectionYear {
  year: number;
  /** This year's prices as a multiple of the balance date's year's. Dividing an amount by it gives today's dollars. */
  priceIndex: number;
  people: PerPartner<PersonYear>;
  /** The household's living spending: spending while working, or retirement spending. */
  spending: number;
}

export interface PersonYear {
  /** Career pay. */
  pay: number;
  rrsp: AccountFlows;
  tfsa: AccountFlows;
  nonRegistered: AccountFlows;
}

/** An account's year: start + contributions + return − withdrawals = end. */
export interface AccountFlows {
  start: number;
  contributions: number;
  return: number;
  withdrawals: number;
  end: number;
}

/** Projects a scenario from the end of the balance date's month to the last death. */
// shortcut: a plain projection whatever the headline, with no tax; solve for the headline and add tax once the solvers
// and the tax rules exist.
export function runScenario(
  profile: HouseholdProfile,
  scenario: Scenario,
): Projection {
  const { people, balanceDate } = profile;
  const retirementYears = retirementYearsOf(balanceDate, scenario);
  // Each person dies on 31 December of the year they reach their death age.
  const lastDeathYear = Math.max(
    ...partners.map(
      (partner) =>
        people[partner].born.year + scenario.assumptions.deathAges[partner],
    ),
  );
  const years: ProjectionYear[] = [];
  let yearMoneyRunsOut: number | null = null;
  let balances = eachPartner((partner) =>
    eachAccount((kind) => people[partner][kind].balance),
  );
  for (let year = openingYearOf(balanceDate); year <= lastDeathYear; year++) {
    const { projectionYear, uncovered } = projectedYear(
      profile,
      scenario,
      retirementYears,
      year,
      balances,
    );
    years.push(projectionYear);
    if (uncovered > 0) yearMoneyRunsOut ??= year;
    balances = endBalances(projectionYear);
  }
  // With no projection year, the last death is at the end of the balance date's year, whose prices are today's.
  const lastPriceIndex = years.at(-1)?.priceIndex ?? 1;
  return {
    years,
    yearMoneyRunsOut,
    lowestPoint: lowestPoint(years, firstRetirementYear(retirementYears)),
    whatsLeft: {
      amount: investments(balances) / lastPriceIndex,
      rrsp:
        total(partners.map((partner) => balances[partner].rrsp)) /
        lastPriceIndex,
    },
  };
}

type AccountKind = "rrsp" | "tfsa" | "nonRegistered";
type PerAccount<T> = Record<AccountKind, T>;

/** What a dollar grows to over the year, and by mid-year. */
interface Growth {
  year: number;
  toMidYear: number;
}

/** Each person's first year without career pay. */
function retirementYearsOf(
  balanceDate: YearMonth,
  { people }: Scenario,
): PerPartner<number> {
  // Someone already retired has no retirement date: their career pay ended before the balance date.
  return eachPartner(
    (partner) => people[partner].plannedRetirementYear ?? balanceDate.year,
  );
}

/** A year of the projection, and how much of its shortfall the investments couldn't cover. */
function projectedYear(
  { people, balanceDate, spendingWhileWorking }: HouseholdProfile,
  { retirementSpending, assumptions }: Scenario,
  retirementYears: PerPartner<number>,
  year: number,
  balances: PerPartner<PerAccount<number>>,
): { projectionYear: ProjectionYear; uncovered: number } {
  const { inflation, wageGrowth, investmentReturn } = assumptions;
  // The opening year's regular flows are scaled to its months. Its return compounds over them.
  const yearFraction =
    year === balanceDate.year ? (12 - balanceDate.month) / 12 : 1;
  const yearsOn = year - balanceDate.year;
  const priceIndex = (1 + inflation) ** yearsOn;
  // Contributions and withdrawals land halfway through the year.
  const growth = {
    year: (1 + investmentReturn) ** yearFraction,
    toMidYear: (1 + investmentReturn) ** (yearFraction / 2),
  };
  const pay = eachPartner((partner) =>
    year < retirementYears[partner]
      ? people[partner].pay * (1 + wageGrowth) ** yearsOn * yearFraction
      : 0,
  );
  // Both spending figures are in today's dollars.
  const spending =
    (year < firstRetirementYear(retirementYears)
      ? spendingWhileWorking
      : retirementSpending) *
    priceIndex *
    yearFraction;
  const surplus = pay.first + pay.second - spending;
  const contributions = contributionsFor(surplus, pay);
  const { withdrawals, uncovered } = withdrawalsFor(
    Math.max(-surplus, 0),
    balances,
    growth.toMidYear,
  );
  const projectionYear = {
    year,
    priceIndex,
    people: eachPartner((partner) => ({
      pay: pay[partner],
      ...eachAccount((kind) =>
        accountFlows(
          balances[partner][kind],
          contributions[partner][kind],
          withdrawals[partner][kind],
          growth,
        ),
      ),
    })),
    spending,
  };
  return { projectionYear, uncovered };
}

function contributionsFor(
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

/**
 * Each partner's withdrawals to cover a shortfall, in the drawdown order, each kind of account drawn from both
 * partners in proportion to their balances, and how much of it is left uncovered. A withdrawal can take what an
 * account holds by mid-year.
 */
function withdrawalsFor(
  shortfall: number,
  balances: PerPartner<PerAccount<number>>,
  growthToMidYear: number,
): { withdrawals: PerPartner<PerAccount<number>>; uncovered: number } {
  const withdrawals = eachPartner(() => ({ ...noFlows }));
  let uncovered = shortfall;
  for (const kind of drawdownOrder) {
    const held = balances.first[kind] + balances.second[kind];
    const drawn = Math.min(uncovered, held * growthToMidYear);
    if (drawn === 0) continue;
    for (const partner of partners)
      withdrawals[partner][kind] = (drawn * balances[partner][kind]) / held;
    uncovered -= drawn;
  }
  return { withdrawals, uncovered };
}

function accountFlows(
  start: number,
  contributions: number,
  withdrawals: number,
  growth: Growth,
): AccountFlows {
  const investmentReturn =
    start * (growth.year - 1) +
    (contributions - withdrawals) * (growth.toMidYear - 1);
  return {
    start,
    contributions,
    return: investmentReturn,
    withdrawals,
    end: start + contributions + investmentReturn - withdrawals,
  };
}

function lowestPoint(
  years: ProjectionYear[],
  firstRetirementYear: number,
): Projection["lowestPoint"] {
  let lowest: Projection["lowestPoint"] = null;
  for (const projectionYear of years) {
    const { year, priceIndex } = projectionYear;
    if (year < firstRetirementYear) continue;
    const amount = investments(endBalances(projectionYear)) / priceIndex;
    if (!lowest || amount < lowest.amount) lowest = { amount, year };
  }
  return lowest;
}

const eachAccount = <T>(value: (kind: AccountKind) => T): PerAccount<T> => ({
  rrsp: value("rrsp"),
  tfsa: value("tfsa"),
  nonRegistered: value("nonRegistered"),
});

const firstRetirementYear = (retirementYears: PerPartner<number>) =>
  Math.min(retirementYears.first, retirementYears.second);

const endBalances = ({ people }: ProjectionYear) =>
  eachPartner((partner) => eachAccount((kind) => people[partner][kind].end));

/** The household's investments: every account of both partners. */
const investments = (balances: PerPartner<PerAccount<number>>) =>
  total(partners.flatMap((partner) => Object.values(balances[partner])));

const total = (amounts: number[]) =>
  amounts.reduce((sum, amount) => sum + amount, 0);

const noFlows = eachAccount(() => 0);
// shortcut: no RRIF minimums and no tax on withdrawals; replace with the drawdown strategy once both are modelled.
const drawdownOrder: AccountKind[] = ["nonRegistered", "rrsp", "tfsa"];
