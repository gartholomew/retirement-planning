// PROTOTYPE, throw away. A toy projection so the levers move plausible numbers.
// It is NOT the engine: tax, CPP, OAS and the RRIF minimum are crude stand-ins,
// and every figure in the household below is invented.

export const THIS_YEAR = 2026;

export const household = {
  people: [
    { name: 'Alex', born: 1985, salary: 98_000, rrsp: 145_000, tfsa: 68_000, cpp65: 13_500, planningAge: 92 },
    { name: 'Sam', born: 1987, salary: 84_000, rrsp: 98_000, tfsa: 61_000, cpp65: 11_800, planningAge: 97 },
  ],
  nonRegistered: 42_000,
  workingSpending: 78_000,
  mortgage: { balance: 410_000, rate: 0.044, payment: 30_600 }, // payment is fixed in future dollars
  home: { value: 1_050_000, downsizeTo: 650_000, sellingCost: 0.04 },
};

export type Pair<T> = [T, T];
export type Home = 'keep' | 'payoff' | 'downsize';
export type SolveFor = 'spending' | 'date' | 'none';

export type Scenario = {
  id: string;
  name: string;
  solveFor: SolveFor;
  retire: Pair<number>; // retirement year per person
  spending: number; // retirement spending, today's dollars (ignored when solving for spending)
  cppAge: Pair<number>;
  oasAge: Pair<number>;
  phasedYears: Pair<number>; // years of part-time work after the retirement date
  phasedIncome: number; // per person per year, today's dollars
  equity: number; // one payout, 0 = none
  equityYear: number;
  home: Home;
  homeYear: number;
  returnPct: number; // nominal
  inflationPct: number;
  survivorPct: number;
};

export type StressId = 'lowerReturns' | 'marketFall' | 'highInflation' | 'longerLife';
export const STRESS: { id: StressId; label: string; short: string }[] = [
  { id: 'lowerReturns', label: 'Lower returns (1 point lower throughout)', short: 'Lower returns' },
  { id: 'marketFall', label: 'Market fall at retirement (−25% in one year)', short: 'Market fall' },
  { id: 'highInflation', label: 'High early inflation (+3 points for 5 years)', short: 'High inflation' },
  { id: 'longerLife', label: 'Longer life (last survivor +5 years)', short: 'Longer life' },
];

export type PersonYear = {
  alive: boolean;
  age: number;
  employment: number;
  cpp: number;
  oas: number;
  rrspWithdrawal: number;
  rrspContribution: number;
  tfsaWithdrawal: number;
  tfsaContribution: number;
  taxable: number;
  federalTax: number;
  bcTax: number;
  oasRecovery: number;
};

export type Year = {
  year: number;
  people: Pair<PersonYear>;
  nonRegWithdrawal: number;
  nonRegContribution: number;
  equity: number;
  spending: number;
  mortgagePayment: number;
  homeCash: number;
  rrsp: Pair<number>;
  tfsa: Pair<number>;
  nonReg: number;
  investments: number;
  mortgageBalance: number;
  shortfall: number;
  inflator: number; // multiply today's dollars by this to get this year's future dollars
};

export type Projection = {
  years: Year[];
  lasts: boolean;
  runsOutYear: number | null;
  lowest: { amount: number; year: number };
  leftAtEnd: number;
  leftAtEndRrsp: number;
  firstDeath: number;
  lastDeath: number;
};

// Crude combined federal + BC brackets, today's dollars. Stand-in only.
const BRACKETS: [number, number][] = [[16_000, 0], [55_000, 0.2], [110_000, 0.31], [180_000, 0.4], [Infinity, 0.48]];
function tax(income: number) {
  let t = 0, lo = 0;
  for (const [hi, rate] of BRACKETS) {
    if (income > lo) t += (Math.min(income, hi) - lo) * rate;
    lo = hi;
  }
  return t;
}
function marginal(income: number) {
  return (BRACKETS.find(([hi]) => income < hi) ?? BRACKETS[BRACKETS.length - 1])[1];
}

type Stress = { id: StressId | null };

export function project(s: Scenario, stress: Stress = { id: null }): Projection {
  const P = household.people;
  const death = P.map((p) => p.born + p.planningAge) as Pair<number>;
  const lastIdx = death[0] >= death[1] ? 0 : 1;
  if (stress.id === 'longerLife') death[lastIdx] += 5;
  const firstRetire = Math.min(...s.retire);
  const shockStart = Math.max(firstRetire, THIS_YEAR);
  const end = Math.max(...death);

  const rrsp: Pair<number> = [P[0].rrsp, P[1].rrsp];
  const tfsa: Pair<number> = [P[0].tfsa, P[1].tfsa];
  let nonReg = household.nonRegistered;
  let mortgage = household.mortgage.balance;
  let inflator = 1;
  let runsOutYear: number | null = null;
  let lowest = { amount: Infinity, year: firstRetire };
  const years: Year[] = [];

  for (let y = THIS_YEAR; y <= end; y++) {
    const ret = s.returnPct / 100 - (stress.id === 'lowerReturns' ? 0.01 : 0);
    const inf = s.inflationPct / 100 + (stress.id === 'highInflation' && y >= shockStart && y < shockStart + 5 ? 0.03 : 0);
    const nominal = stress.id === 'marketFall' && y === shockStart ? -0.25 : ret;
    const real = (1 + nominal) / (1 + inf) - 1;
    const alive = [y < death[0], y < death[1]] as Pair<boolean>;
    const bothAlive = alive[0] && alive[1];

    const people = P.map((p, i) => {
      const age = y - p.born;
      const retireAge = s.retire[i] - p.born;
      const working = y < s.retire[i];
      const phased = !working && y < s.retire[i] + s.phasedYears[i];
      const employment = !alive[i] ? 0 : working ? p.salary * 1.01 ** (y - THIS_YEAR) : phased ? s.phasedIncome : 0;
      const coverage = Math.min(1, (Math.min(retireAge, 65) - 22) / 36);
      const factor = 1 + (s.cppAge[i] - 65) * (s.cppAge[i] < 65 ? 0.072 : 0.084);
      const ownCpp = age >= s.cppAge[i] ? p.cpp65 * coverage * factor : 0;
      const oas = age >= s.oasAge[i] ? 8_900 * (1 + 0.072 * (s.oasAge[i] - 65)) : 0;
      const rrspContribution = working && alive[i] ? Math.min(employment * 0.1, 32_000) : 0;
      const rrifMin = age >= 72 ? rrsp[i] * Math.min(0.2, Math.max(0.054, 1 / (90 - age))) : 0;
      return { alive: alive[i], age, employment, cpp: ownCpp, oas: alive[i] ? oas : 0, rrspContribution, rrspWithdrawal: rrifMin, tfsaWithdrawal: 0, tfsaContribution: 0, taxable: 0, federalTax: 0, bcTax: 0, oasRecovery: 0 } as PersonYear;
    }) as Pair<PersonYear>;
    // Survivor: crude 60% of the deceased's CPP, capped; the dead have no income.
    for (const i of [0, 1] as const) {
      const o = 1 - i;
      if (!alive[i]) { people[i].cpp = 0; people[i].employment = 0; people[i].rrspWithdrawal = 0; continue; }
      if (!alive[o]) people[i].cpp = Math.min(17_000, people[i].cpp + 0.6 * people[o].cpp);
    }
    // Accounts of the deceased roll to the survivor.
    for (const i of [0, 1] as const) {
      if (!alive[i] && alive[1 - i]) { rrsp[1 - i] += rrsp[i]; tfsa[1 - i] += tfsa[i]; rrsp[i] = 0; tfsa[i] = 0; }
    }

    const equity = s.equity > 0 && y === s.equityYear ? s.equity : 0;
    let homeCash = 0;
    const mortgagePayment = mortgage > 0 ? Math.min(household.mortgage.payment, mortgage * (1 + household.mortgage.rate)) / inflator : 0;
    mortgage = Math.max(0, mortgage * (1 + household.mortgage.rate) - household.mortgage.payment);
    if (s.home !== 'keep' && y === s.homeYear) {
      if (s.home === 'downsize') homeCash += household.home.value * (1 - household.home.sellingCost) - household.home.downsizeTo;
      homeCash -= mortgage / inflator;
      mortgage = 0;
    }
    const spending = !alive[0] && !alive[1] ? 0
      : y < firstRetire ? household.workingSpending
      : bothAlive ? s.spending : s.spending * s.survivorPct / 100;

    const taxOf = (i: number, extra = 0) => {
      const p = people[i];
      const taxable = p.employment + p.cpp + p.oas + p.rrspWithdrawal + extra - p.rrspContribution + (i === 0 ? equity * 0.5 : 0);
      return { taxable, tax: tax(taxable) + Math.min(p.oas, Math.max(0, (taxable - 95_000) * 0.15)) };
    };
    const cashIn = () => people.reduce((sum, p, i) => sum + p.employment + p.cpp + p.oas + p.rrspWithdrawal - p.rrspContribution - taxOf(i).tax, 0) + equity + homeCash;
    let gap = spending + mortgagePayment - cashIn();
    let nonRegWithdrawal = 0, nonRegContribution = 0;
    for (const i of [0, 1] as const) rrsp[i] += people[i].rrspContribution - people[i].rrspWithdrawal;

    if (gap < 0) {
      for (const i of [0, 1] as const) {
        if (!alive[i]) continue;
        const c = Math.min(7_000, -gap);
        people[i].tfsaContribution = c; tfsa[i] += c; gap += c;
      }
      nonRegContribution = -gap; nonReg -= gap; gap = 0;
    } else {
      nonRegWithdrawal = Math.min(nonReg, gap); nonReg -= nonRegWithdrawal; gap -= nonRegWithdrawal;
      for (const i of [0, 1] as const) {
        if (gap <= 0 || rrsp[i] <= 0) continue;
        const gross = Math.min(rrsp[i], gap / (1 - marginal(taxOf(i).taxable)));
        people[i].rrspWithdrawal += gross; rrsp[i] -= gross;
        gap -= gross * (1 - marginal(taxOf(i).taxable - gross));
      }
      for (const i of [0, 1] as const) {
        if (gap <= 0) continue;
        const w = Math.min(tfsa[i], gap);
        people[i].tfsaWithdrawal = w; tfsa[i] -= w; gap -= w;
      }
    }
    const shortfall = Math.max(0, gap);
    if (shortfall > 1 && runsOutYear === null) runsOutYear = y;

    for (const i of [0, 1] as const) {
      const { taxable, tax: t } = taxOf(i);
      const recovery = Math.min(people[i].oas, Math.max(0, (taxable - 95_000) * 0.15));
      Object.assign(people[i], { taxable, oasRecovery: recovery, federalTax: (t - recovery) * 0.62, bcTax: (t - recovery) * 0.38 });
      rrsp[i] *= 1 + real; tfsa[i] *= 1 + real;
    }
    nonReg *= 1 + real;
    const investments = rrsp[0] + rrsp[1] + tfsa[0] + tfsa[1] + nonReg;
    if (y >= firstRetire && investments < lowest.amount) lowest = { amount: investments, year: y };
    years.push({ year: y, people, nonRegWithdrawal, nonRegContribution, equity, spending, mortgagePayment, homeCash, rrsp: [...rrsp], tfsa: [...tfsa], nonReg, investments, mortgageBalance: mortgage / inflator, shortfall, inflator });
    inflator *= 1 + inf;
  }
  const last = years[years.length - 1];
  return {
    years,
    lasts: runsOutYear === null,
    runsOutYear,
    lowest: lowest.amount === Infinity ? { amount: 0, year: firstRetire } : lowest,
    leftAtEnd: last.investments,
    leftAtEndRrsp: last.rrsp[0] + last.rrsp[1],
    firstDeath: Math.min(...death),
    lastDeath: end,
  };
}

const lastsWith = (s: Scenario, stress: Stress) => project(s, stress).lasts;

export function solveSpending(s: Scenario, stress: Stress = { id: null }) {
  let lo = 0, hi = 400_000;
  for (let n = 0; n < 40 && hi - lo > 1; n++) {
    const mid = (lo + hi) / 2;
    if (lastsWith({ ...s, spending: mid }, stress)) lo = mid; else hi = mid;
  }
  return Math.floor(lo);
}

export function solveDate(s: Scenario, stress: Stress = { id: null }): Pair<number> | null {
  const gap = s.retire[1] - s.retire[0];
  for (let a = THIS_YEAR; a <= 2065; a++) {
    const retire: Pair<number> = [a, a + gap];
    if (lastsWith({ ...s, retire }, stress)) return retire;
  }
  return null;
}

export function requiredReturn(s: Scenario) {
  let lo = -5, hi = 15;
  if (!lastsWith({ ...s, returnPct: hi }, { id: null })) return null;
  for (let n = 0; n < 30 && hi - lo > 0.01; n++) {
    const mid = (lo + hi) / 2;
    if (lastsWith({ ...s, returnPct: mid }, { id: null })) hi = mid; else lo = mid;
  }
  return hi;
}

export type Headline =
  | { kind: 'spending'; value: number }
  | { kind: 'date'; value: Pair<number> | null }
  | { kind: 'none'; lasts: boolean; runsOutYear: number | null };

export type Result = {
  scenario: Scenario; // with the solved figure filled in, so its projection is the one shown
  projection: Projection;
  headline: Headline;
  stress: { id: StressId; headline: Headline }[];
  requiredReturn: number | null;
};

function headlineFor(s: Scenario, stress: Stress): { headline: Headline; solved: Scenario } {
  if (s.solveFor === 'spending') {
    const value = solveSpending(s, stress);
    return { headline: { kind: 'spending', value }, solved: { ...s, spending: value } };
  }
  if (s.solveFor === 'date') {
    const value = solveDate(s, stress);
    return { headline: { kind: 'date', value }, solved: value ? { ...s, retire: value } : s };
  }
  const p = project(s, stress);
  return { headline: { kind: 'none', lasts: p.lasts, runsOutYear: p.runsOutYear }, solved: s };
}

export function run(s: Scenario): Result {
  const { headline, solved } = headlineFor(s, { id: null });
  return {
    scenario: solved,
    projection: project(solved),
    headline,
    stress: STRESS.map(({ id }) => ({ id, headline: headlineFor(s, { id }).headline })),
    requiredReturn: s.solveFor === 'none' ? requiredReturn(s) : null,
  };
}

export const realReturn = (s: Scenario) => ((1 + s.returnPct / 100) / (1 + s.inflationPct / 100) - 1) * 100;

const base: Scenario = {
  id: 'base', name: 'Both retire 2042', solveFor: 'spending',
  retire: [2042, 2044], spending: 70_000,
  cppAge: [65, 65], oasAge: [65, 65], phasedYears: [0, 0], phasedIncome: 30_000,
  equity: 0, equityYear: 2029, home: 'keep', homeYear: 2050,
  returnPct: 4.8, inflationPct: 2.1, survivorPct: 70,
};

/** Sharing round: a fresh scenario, for "+" and the first one after setup: each person retires the year they turn 65. */
export const freshScenario = (name: string): Scenario => ({
  ...base, id: crypto.randomUUID(), name, retire: [household.people[0].born + 65, household.people[1].born + 65],
});

export const savedScenarios: Scenario[] = [
  base,
  { ...base, id: 'early', name: 'Retire 2038, phased', retire: [2038, 2040], phasedYears: [5, 5], cppAge: [70, 70], oasAge: [70, 70] },
  { ...base, id: 'payout', name: 'Payout in 2029', equity: 100_000, equityYear: 2029 }, // profile round: downsizing is post-v1
];
