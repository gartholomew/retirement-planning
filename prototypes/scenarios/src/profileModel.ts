// PROTOTYPE, throw away. The household profile as the entry screens hold it, a fictional example household,
// the checks, and toy derived figures (CPP at 65, mortgage payoff, money left to save). None of it is the engine,
// and every figure is invented.

export type YM = { year: number; month: number }; // month 1–12
export type Freq = 'monthly' | 'semi-monthly' | 'bi-weekly' | 'weekly';
export type Person = {
  name: string;
  born: YM | null;
  retired: boolean; // retired from their career job; any pay is then part-time
  pay: number | null; // per year before tax
  record: string; // the pasted earnings record, as typed
  yearsAbroad: number | null; // since turning 18
  rrsp: number | null;
  rrspRoom: number | null; // room left at the balance date
  tfsa: number | null;
  tfsaRoom: number | null;
  nonReg: number | null; // cash included
  costBase: number | null;
  shares: boolean;
  sharesBought: number | null; // year of the most recent purchase
};
export type Mortgage = { balance: number | null; rate: number | null; payment: number | null; freq: Freq; termEnd: YM | null; original: number | null };
export type Profile = {
  people: [Person, Person];
  spending: number | null; // working-years spending, per year
  mortgage: Mortgage | null;
  balanceDate: YM | null;
  saved: Record<string, YM>; // when each position field was last saved (the UI keeps this, not the engine)
};

export const POSITIONS = ['rrsp', 'rrspRoom', 'tfsa', 'tfsaRoom', 'nonReg', 'costBase'] as const;
const LABELS: Record<string, string> = {
  name: 'name', born: 'birth month', pay: 'pay', yearsAbroad: 'years outside Canada', rrsp: 'RRSP or RRIF', rrspRoom: 'RRSP room left',
  tfsa: 'TFSA', tfsaRoom: 'TFSA room left', nonReg: 'non-registered', costBase: 'non-registered cost base', sharesBought: 'share purchase year',
  balance: 'mortgage balance', rate: 'mortgage rate', payment: 'mortgage payment', termEnd: 'term end', original: 'original mortgage', spending: 'spending',
};

export const ymIndex = (d: YM) => d.year * 12 + d.month - 1;
export const fromIndex = (n: number): YM => ({ year: Math.floor(n / 12), month: (n % 12) + 1 });
export const ymText = (d: YM | null, long = true) =>
  d ? new Date(d.year, d.month - 1).toLocaleDateString('en-CA', { month: long ? 'long' : 'short', year: 'numeric' }) : '—';
export const ageAt = (born: YM, now: YM) => Math.floor((ymIndex(now) - ymIndex(born)) / 12);
export const who = (p: Profile, i: number) => p.people[i].name.trim() || (i === 0 ? 'First person' : 'Second person');
const cad = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
export const money = (n: number) => cad.format(n);

export const positionKeys = (p: Profile) => [...[0, 1].flatMap((i) => POSITIONS.map((k) => `${i}.${k}`)), ...(p.mortgage ? ['m.balance'] : [])];
export function get(p: Profile, key: string): unknown {
  const [i, f] = key.split('.');
  return i === 'm' ? p.mortgage?.[f as keyof Mortgage] : i === 'h' ? p[f as 'spending'] : p.people[+i][f as keyof Person];
}
export const keyLabel = (p: Profile, key: string) => {
  const [i, f] = key.split('.');
  return i === 'm' || i === 'h' ? LABELS[f] : `${who(p, +i)}'s ${LABELS[f]}`;
};

/** Saving: the listed position fields take the clock's month, and so does the household's one balance date. */
export function stampPositions(next: Profile, stamp: string[], now: YM): Profile {
  if (!stamp.length) return next;
  const saved = { ...next.saved };
  for (const k of stamp) saved[k] = now;
  return { ...next, saved, balanceDate: now };
}
export const changedPositions = (a: Profile, b: Profile) => positionKeys(b).filter((k) => get(a, k) !== get(b, k));
/** Entered balances not saved since an earlier month than the balance date: treated as current, which understates. */
export const staleKeys = (p: Profile) =>
  p.balanceDate ? positionKeys(p).filter((k) => get(p, k) != null && p.saved[k] && ymIndex(p.saved[k]) < ymIndex(p.balanceDate!)) : [];
/** "Sam's balances are from August 2026", grouped by person. */
export function staleSummary(p: Profile) {
  const keys = staleKeys(p);
  if (!keys.length) return '';
  const groups = [...new Set(keys.map((k) => k.split('.')[0]))].map((g) => {
    const ks = keys.filter((k) => k.startsWith(`${g}.`)), all = g !== 'm' && ks.length === POSITIONS.length;
    const what = g === 'm' ? 'The mortgage balance' : all ? `${who(p, +g)}'s balances` : ks.map((k) => keyLabel(p, k)).join(', ');
    return `${what} ${all || ks.length > 1 ? 'are' : 'is'} from ${ymText(p.saved[ks[0]])}`;
  });
  return `${groups.join('; ')}, treated as current, which understates.`;
}
export const balanceAgeMonths = (p: Profile, now: YM) => (p.balanceDate ? ymIndex(now) - ymIndex(p.balanceDate) : 0);
export const OLD_AFTER_MONTHS = 3;

// ——— Checks ———

const TFSA_LIMITS: Record<number, number> = { 2009: 5000, 2010: 5000, 2011: 5000, 2012: 5000, 2013: 5500, 2014: 5500, 2015: 10000, 2016: 5500, 2017: 5500, 2018: 5500, 2019: 6000, 2020: 6000, 2021: 6000, 2022: 6000, 2023: 6500, 2024: 7000, 2025: 7000, 2026: 7000 };
export function tfsaMax(born: YM, year: number) {
  let sum = 0;
  for (let y = Math.max(2009, born.year + 18); y <= year; y++) sum += TFSA_LIMITS[y] ?? 7000;
  return sum;
}

export type Issues = {
  needed: Record<string, string>; // missing before any result can be shown
  errors: Record<string, string>; // entered but impossible
  notes: string[]; // fine, but worth knowing
};

export function check(p: Profile, now: YM): Issues {
  const needed: Record<string, string> = {}, errors: Record<string, string> = {}, notes: string[] = [];
  p.people.forEach((x, i) => {
    const k = (f: string) => `${i}.${f}`, n = who(p, i);
    if (!x.name.trim()) needed[k('name')] = 'Enter a first name or nickname';
    if (i === 1 && x.name.trim() && x.name.trim() === p.people[0].name.trim()) errors[k('name')] = 'Use a different name from the first person';
    if (!x.born) needed[k('born')] = 'Enter the month and year of birth';
    else if (ageAt(x.born, now) < 18) errors[k('born')] = 'Must be 18 or older';
    else if (x.born.year < 1926) errors[k('born')] = 'Check the year';
    if (!x.retired && x.pay == null) needed[k('pay')] = 'Enter pay, or mark them as retired';
    if (x.yearsAbroad != null && x.born) {
      const max = Math.max(0, ageAt(x.born, now) - 18);
      if (!Number.isInteger(x.yearsAbroad)) errors[k('yearsAbroad')] = 'Whole years';
      else if (x.yearsAbroad > max) errors[k('yearsAbroad')] = `At most ${max}: ${n} turned 18 in ${x.born.year + 18}`;
      else if (x.born && max - x.yearsAbroad + Math.max(0, 65 - ageAt(x.born, now)) < 40)
        notes.push(`${n} will have about ${max - x.yearsAbroad + Math.max(0, 65 - ageAt(x.born, now))} of 40 years in Canada at 65, so a partial OAS.`);
    }
    if (x.born && x.tfsaRoom != null && x.tfsaRoom > tfsaMax(x.born, now.year))
      errors[k('tfsaRoom')] = `More than anyone ${n}'s age could have in ${now.year} (${money(tfsaMax(x.born, now.year))})`;
    if (x.nonReg && x.costBase == null) notes.push(`${n}'s non-registered cost base is blank, so all of it is counted as gain. That overstates tax.`);
    if (x.shares && x.sharesBought == null) needed[k('sharesBought')] = 'Enter the year, or untick employer shares';
    if (x.sharesBought != null && x.sharesBought > now.year) errors[k('sharesBought')] = "Can't be in the future";
    if (!x.record.trim()) notes.push(`${n} has no earnings record, so every past year counts as zero. That understates CPP.`);
    else {
      const r = parseRecord(x.record, now);
      // Unread lines count as zero, which only understates CPP, so they warn and never block.
      if (r.flagged.length) notes.push(`${n}'s earnings record has ${r.flagged.length} line${r.flagged.length > 1 ? 's' : ''} that couldn't be read. ${r.flagged.length > 1 ? 'They count' : 'It counts'} as zero, which understates CPP.`);
    }
  });
  if (p.spending == null) needed['h.spending'] = 'Enter spending per year';
  const m = p.mortgage;
  if (m) {
    for (const f of ['balance', 'rate', 'payment', 'termEnd', 'original'] as const) if (m[f] == null) needed[`m.${f}`] = 'Needed for the mortgage';
    if (m.rate != null && (m.rate <= 0 || m.rate > 25)) errors['m.rate'] = 'Between 0% and 25%';
    const e = mortgageEcho(m, now);
    if (e && !e.payoff) errors['m.payment'] = `Doesn't cover the interest (${money(e.interest)} a payment). Check the payment and how often it's paid.`;
    if (m.original != null && m.balance != null && m.original < m.balance) errors['m.original'] = "Can't be less than the balance owed now";
    if (m.termEnd && ymIndex(m.termEnd) < ymIndex(now)) errors['m.termEnd'] = 'This term has ended. Enter the end of the current term.';
    if (m.termEnd && ymIndex(m.termEnd) > ymIndex(now) + 120) errors['m.termEnd'] = 'A term is at most 10 years';
  }
  return { needed, errors, notes };
}

// ——— Earnings record (the parsing rules from "CPP, OAS and the survivor in v1") ———

export const MSCA = 'https://srv136.services.gc.ca/sc/msca-mdsc/portal-portail/pro/socv-vecc/socv/earnings-contributions?view';
export type Parsed = { years: Map<number, number>; flagged: string[]; duplicates: number[]; gaps: number[] };

export function parseRecord(text: string, now: YM): Parsed {
  const years = new Map<number, number>(), flagged: string[] = [], duplicates: number[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim(), y = Number(line.match(/^(\d{4})\b/)?.[1]);
    if (!y || y === now.year) continue; // headings and other lines are skipped; this year comes from pay
    const amounts = [...line.matchAll(/\$\s?([\d,]+\.\d{2})/g)].map((a) => Number(a[1].replace(/,/g, '')));
    let base: number;
    if (amounts.length) {
      const want = y < 2019 ? 3 : y < 2024 ? 5 : 7;
      if (amounts.length !== want) { flagged.push(`${y}: expected ${want} dollar amounts, found ${amounts.length}`); continue; }
      base = amounts[want === 3 ? 2 : want === 5 ? 3 : 4];
    } else {
      const t = line.match(/^\d{4}\s+\$?([\d,]+(?:\.\d+)?)\s*$/); // a typed "year amount" line
      if (!t) { flagged.push(`${y}: couldn't read "${line.slice(0, 40)}"`); continue; }
      base = Number(t[1].replace(/,/g, ''));
    }
    if (years.has(y)) duplicates.push(y);
    years.set(y, base);
  }
  const ys = [...years.keys()].sort((a, b) => a - b), gaps: number[] = [];
  for (let y = ys[0]; y < ys[ys.length - 1]; y++) if (!years.has(y)) gaps.push(y);
  return { years, flagged, duplicates, gaps };
}

const YMPE = (y: number) => Math.round((74_600 * 1.03 ** (y - 2026)) / 100) * 100; // toy wage index, not the real YMPE

/** TOY "CPP at 65": the record alone, started this year. Not the Act's formula. */
export function toyCpp65(r: Parsed, born: YM | null, now: YM) {
  if (!born || !r.years.size) return null;
  const n = Math.max(1, now.year - (born.year + 18));
  let sum = 0;
  for (const [y, e] of r.years) if (y >= born.year + 18) sum += Math.min(1, e / YMPE(y));
  return 1507.65 * Math.min(1, sum / (n * 0.83));
}

// ——— Mortgage ———

export const PER_YEAR: Record<Freq, number> = { monthly: 12, 'semi-monthly': 24, 'bi-weekly': 26, weekly: 52 };
/** Half-yearly compounding; payoff assumes renewals at the same rate. */
export function mortgageEcho(m: Mortgage, now: YM) {
  if (m.balance == null || m.rate == null || m.payment == null || m.balance <= 0) return null;
  const n = PER_YEAR[m.freq], r = (1 + m.rate / 200) ** (2 / n) - 1, interest = m.balance * r;
  if (m.payment <= interest) return { interest, payoff: null, yearly: m.payment * n };
  const payments = r ? -Math.log(1 - interest / m.payment) / Math.log(1 + r) : m.balance / m.payment;
  return { interest, payoff: fromIndex(ymIndex(now) + Math.ceil((payments / n) * 12)), yearly: m.payment * n };
}
export const prepaymentLimit = (m: Mortgage) => Math.max(100, Math.min(0.15 * (m.original ?? 0), m.balance ?? 0));

/** TOY: pay after a flat 28% for tax and payroll deductions, less spending and mortgage payments. */
export function toyLeftToSave(p: Profile, now: YM) {
  if (p.spending == null) return null;
  const pay = p.people.reduce((s, x) => s + (x.pay ?? 0), 0);
  const mortgage = p.mortgage ? (mortgageEcho(p.mortgage, now)?.yearly ?? 0) : 0;
  return pay * 0.72 - p.spending - mortgage;
}

// ——— Households ———

export const blankPerson = (): Person => ({
  name: '', born: null, retired: false, pay: null, record: '', yearsAbroad: 0, rrsp: null, rrspRoom: null, tfsa: null, tfsaRoom: null,
  nonReg: null, costBase: null, shares: false, sharesBought: null,
});
export const blankProfile = (): Profile => ({ people: [blankPerson(), blankPerson()], spending: null, mortgage: null, balanceDate: null, saved: {} });
export const blankMortgage = (): Mortgage => ({ balance: null, rate: null, payment: null, freq: 'monthly', termEnd: null, original: null });

const c = (x: number) => `$${x.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** An invented Statement of Contributions table in the statement's layout, from yearly earnings. */
export function inventedStatement(earnings: [number, number][], twist = false) {
  const head = 'Year\tYour contributions\tYour pensionable earnings\n\tBase portion\tFirst additional portion\tSecond additional portion\tTotal\tBase portion\tFirst additional portion\tSecond additional portion';
  const rows = earnings.map(([y, e], i) => {
    const ympe = YMPE(y), base = Math.min(e, ympe), second = y >= 2024 ? Math.max(0, Math.min(e, ympe * 1.14) - ympe) : 0;
    const bc = Math.max(0, base - 3500) * 0.0495, fc = y >= 2019 ? Math.max(0, base - 3500) * 0.01 : 0, sc = second * 0.04;
    const cols = y < 2019 ? [bc, bc, base] : y < 2024 ? [bc, fc, bc + fc, base, base] : [bc, fc, sc, bc + fc + sc, base, base, second];
    if (twist && i === 3) cols.pop(); // a row the parser must flag
    return `${y}\t${cols.map(c).join('\t')}${twist && i === 5 ? ' M' : ''}`;
  });
  if (twist) rows.splice(7, 2); // a gap
  return `${head}\n${rows.join('\n')}`;
}
const earningsFrom = (from: number, to: number, start: number, growth: number): [number, number][] =>
  Array.from({ length: to - from + 1 }, (_, i) => [from + i, Math.round(start * growth ** i)]);
export const SAMPLE_STATEMENT = inventedStatement(earningsFrom(2009, 2025, 18_000, 1.08), true);

export function exampleProfile(): Profile {
  const nov: YM = { year: 2026, month: 11 }, aug: YM = { year: 2026, month: 8 };
  const p: Profile = {
    people: [
      { ...blankPerson(), name: 'Alex', born: { year: 1985, month: 3 }, pay: 98_000, record: inventedStatement(earningsFrom(2006, 2025, 22_000, 1.07)), rrsp: 145_000, rrspRoom: 21_400, tfsa: 68_000, tfsaRoom: 12_500, nonReg: 42_000, costBase: 35_500, shares: true, sharesBought: 2023 },
      { ...blankPerson(), name: 'Sam', born: { year: 1987, month: 8 }, pay: 84_000, yearsAbroad: 3, rrsp: 98_000, rrspRoom: 34_800, tfsa: 61_000, tfsaRoom: 23_000, nonReg: 6_000, costBase: 6_000 },
    ],
    spending: 78_000,
    mortgage: { balance: 412_000, rate: 4.19, payment: 2_650, freq: 'monthly', termEnd: { year: 2028, month: 6 }, original: 520_000 },
    balanceDate: nov,
    saved: {},
  };
  for (const k of positionKeys(p)) p.saved[k] = k.startsWith('1.') ? aug : nov; // Sam's balances weren't updated in November
  return p;
}
