// PROTOTYPE, throw away. Levers as a few discrete choices, for the variants that don't use sliders.
import type { Scenario } from './toyEngine';

// A choice is a change to a scenario; it is "selected" when applying it changes nothing.
export type Choice = { label: string; apply: (s: Scenario) => Scenario };
export type DiscreteLever = { key: string; label: string; group: 'Levers' | 'Assumptions'; choices: Choice[] };

const c = (label: string, apply: (s: Scenario) => Partial<Scenario>): Choice => ({ label, apply: (s) => ({ ...s, ...apply(s) }) });
const years = (from: number, to: number, step: number) => Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);

export const DISCRETE: DiscreteLever[] = [
  { key: 'solveFor', label: 'Solve for', group: 'Levers', choices: [
    c('Spending', () => ({ solveFor: 'spending' })), c('Retirement date', () => ({ solveFor: 'date' })), c('Neither', () => ({ solveFor: 'none' })),
  ] },
  { key: 'both', label: 'Both retire (keeping the gap)', group: 'Levers', choices: years(2034, 2050, 2).map((y) => c(String(y), (s) => ({ retire: [y, y + s.retire[1] - s.retire[0]] }))) },
  { key: 'alex', label: 'Alex retires', group: 'Levers', choices: years(2034, 2050, 2).map((y) => c(String(y), (s) => ({ retire: [y, s.retire[1]] }))) },
  { key: 'sam', label: 'Sam retires', group: 'Levers', choices: years(2034, 2050, 2).map((y) => c(String(y), (s) => ({ retire: [s.retire[0], y] }))) },
  { key: 'spending', label: 'Retirement spending', group: 'Levers', choices: years(50_000, 110_000, 10_000).map((n) => c(`$${n / 1000}k`, () => ({ spending: n }))) },
  { key: 'cpp', label: 'CPP start age (both)', group: 'Levers', choices: [60, 65, 70].map((a) => c(String(a), () => ({ cppAge: [a, a] }))) },
  { key: 'oas', label: 'OAS start age (both)', group: 'Levers', choices: [65, 67, 70].map((a) => c(String(a), () => ({ oasAge: [a, a] }))) },
  { key: 'phased', label: 'Part-time after retiring', group: 'Levers', choices: [0, 2, 5].map((n) => c(n ? `${n} years` : 'None', () => ({ phasedYears: [n, n] }))) },
  { key: 'equity', label: 'Equity payout', group: 'Levers', choices: [
    c('None', () => ({ equity: 0 })), c('$100k in 2029', () => ({ equity: 100_000, equityYear: 2029 })), c('$250k in 2029', () => ({ equity: 250_000, equityYear: 2029 })),
  ] },
  { key: 'home', label: 'The home', group: 'Levers', choices: [
    c('Keep', () => ({ home: 'keep' })), c('Pay off 2035', () => ({ home: 'payoff', homeYear: 2035 })), c('Downsize 2050', () => ({ home: 'downsize', homeYear: 2050 })),
  ] },
  { key: 'survivor', label: 'Survivor spending', group: 'Assumptions', choices: [60, 70, 80, 100].map((p) => c(`${p}%`, () => ({ survivorPct: p }))) },
  { key: 'return', label: 'Investment return', group: 'Assumptions', choices: [3.8, 4.8, 5.8].map((r) => c(r === 4.8 ? '4.8% (PAG 2026)' : `${r}%`, () => ({ returnPct: r }))) },
  { key: 'inflation', label: 'Inflation', group: 'Assumptions', choices: [2.1, 3.1].map((r) => c(r === 2.1 ? '2.1% (PAG 2026)' : `${r}%`, () => ({ inflationPct: r }))) },
];

export const selected = (lever: DiscreteLever, s: Scenario) =>
  lever.choices.findIndex((ch) => JSON.stringify(ch.apply(s)) === JSON.stringify(s));
