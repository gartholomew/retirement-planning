// PROTOTYPE, throw away. Pieces several variants reuse: formatting, charts, the audit view, the switcher.
import { useEffect, useState } from 'react';
import {
  Box, FormControl, InputLabel, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, ToggleButton, ToggleButtonGroup, Typography, useTheme,
} from '@mui/material';
import { LineChart } from '@mui/x-charts/LineChart';
import {
  BarPlot, ChartsAxis, ChartsAxisHighlight, ChartsDataProvider, ChartsLegend, ChartsSurface, ChartsTooltip,
  ChartsWrapper, LinePlot,
} from '@mui/x-charts';
import { household, project, STRESS, type Headline, type Result, type Year } from './toyEngine';

const cad = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', notation: 'compact', maximumFractionDigits: 1 });
export const money = (n: number, step = 1) => cad.format(Math.round(n / step) * step);
export const moneyCompact = (n: number) => compact.format(n);
export const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`;
const P = household.people;

// Chart colours come from the theme (themes.ts); fills get a thin surface-coloured edge so stacked segments separate.
function useChartColors() {
  const t = useTheme();
  return { ...(t.palette as unknown as { series: Record<string, string> }).series, spending: t.palette.text.primary, baseline: t.palette.text.secondary };
}
const gaps = (paper: string) => ({ '& .MuiBarPlot-root rect, & .MuiAreaPlot-root path': { stroke: paper, strokeWidth: 1 } });
// A longer legend dash for line series, so it reads at a glance.
const legendLines = { '& .MuiChartsLabelMark-line': { width: 26, height: 10 } };
export const SCENARIO_COLORS = ['#4e79a7', '#e15759', '#59a14f', '#b07aa1'];

export function headlineText(h: Headline, step = 1) {
  if (h.kind === 'spending') return `${money(h.value, step)} a year`;
  if (h.kind === 'date') return h.value ? `${P[0].name} ${h.value[0]} · ${P[1].name} ${h.value[1]}` : 'No date before 2065';
  return h.lasts ? 'Lasts' : `Runs out: ${h.runsOutYear}`;
}

export function summary(r: Result, step = 1) {
  const s = r.scenario, h = r.headline;
  const lastName = P[0].born + P[0].planningAge >= P[1].born + P[1].planningAge ? P[0].name : P[1].name;
  const dates = `${P[0].name} retires in ${s.retire[0]} at ${s.retire[0] - P[0].born} and ${P[1].name} in ${s.retire[1]} at ${s.retire[1] - P[1].born}`;
  const extras = [
    s.cppAge[0] === s.cppAge[1] ? `CPP at ${s.cppAge[0]}` : `CPP at ${s.cppAge[0]} and ${s.cppAge[1]}`,
    s.phasedYears.some((n) => n > 0) && `${Math.max(...s.phasedYears)} years part-time`,
    s.home === 'downsize' && `downsizing in ${s.homeYear}`,
    s.home === 'payoff' && `paying off the mortgage in ${s.homeYear}`,
    s.equity > 0 && `a ${moneyCompact(s.equity)} equity payout in ${s.equityYear}`,
  ].filter(Boolean).join(', ');
  if (h.kind === 'spending') return `If ${dates}, we can spend ${money(h.value, step)} a year in today's dollars until ${lastName}'s death in ${r.projection.lastDeath}, with ${extras}.`;
  if (h.kind === 'date') return h.value
    ? `To spend ${money(s.spending, step)} a year, ${P[0].name} can retire in ${h.value[0]} and ${P[1].name} in ${h.value[1]}, with ${extras}.`
    : `Spending ${money(s.spending, step)} a year doesn't last at any retirement date before 2065.`;
  return h.lasts
    ? `If ${dates} and we spend ${money(s.spending, step)} a year, the money lasts until ${lastName}'s death in ${r.projection.lastDeath}, with ${extras}.`
    : `If ${dates} and we spend ${money(s.spending, step)} a year, the money runs out in ${h.runsOutYear}, with ${extras}.`;
}

const yearAxis = (years: number[]) => ({ data: years, scaleType: 'point' as const, valueFormatter: (v: number) => String(v), tickInterval: (v: number) => v % 5 === 0, height: 34 }); // the default axis height is too short for this theme's text, which blanks the labels
const moneyAxis = { valueFormatter: (v: number | null) => (v == null ? '' : moneyCompact(v)), width: 56 };
const fmt = (v: number | null) => (v == null ? '' : money(v, 100));

/** Stacked investment balances (today's dollars), the mortgage as a line, optional overlay lines. */
export function BalancesChart({ result, overlays = [], height = 300, onYearClick, hideLegend, axisWidth }: {
  result: Result;
  overlays?: { label: string; data: number[]; color: string; dashed?: boolean }[];
  height?: number;
  onYearClick?: (year: number) => void;
  hideLegend?: boolean;
  axisWidth?: number; // lets a layout line the plot up with its own year scale
}) {
  const ys = result.projection.years;
  const COLORS = useChartColors(), paper = useTheme().palette.background.paper;
  // Overlays can run past this projection (the longer-life stress test), so the axis covers the longest.
  const years = Array.from({ length: Math.max(ys.length, ...overlays.map((o) => o.data.length)) }, (_, i) => ys[0].year + i);
  return (
    <LineChart
      margin={axisWidth === undefined ? undefined : { left: 0, right: 10 }}
      height={height}
      hideLegend={hideLegend}
      xAxis={[yearAxis(years)]}
      yAxis={[{ ...moneyAxis, width: axisWidth ?? moneyAxis.width }]}
      onAxisClick={onYearClick && ((_, d) => d && onYearClick(d.axisValue as number))}
      series={[
        { label: 'RRSP / RRIF', data: ys.map((y) => y.rrsp[0] + y.rrsp[1]), stack: 'b', area: true, showMark: false, labelMarkType: 'square' as const, color: COLORS.rrsp, valueFormatter: fmt },
        { label: 'TFSA', data: ys.map((y) => y.tfsa[0] + y.tfsa[1]), stack: 'b', area: true, showMark: false, labelMarkType: 'square' as const, color: COLORS.tfsa, valueFormatter: fmt },
        { label: 'Non-registered', data: ys.map((y) => y.nonReg), stack: 'b', area: true, showMark: false, labelMarkType: 'square' as const, color: COLORS.nonReg, valueFormatter: fmt },
        { label: 'Mortgage owed', data: ys.map((y) => y.mortgageBalance), showMark: false, color: COLORS.mortgage, valueFormatter: fmt },
        ...overlays.map((o) => ({ label: o.label, data: o.data, showMark: false, color: o.color, valueFormatter: fmt, id: o.label })),
      ]}
      sx={{ ...gaps(paper), ...legendLines, ...Object.fromEntries(overlays.filter((o) => o.dashed).map((o) => [`& path[data-series="${o.label}"]`, { strokeDasharray: '5 4' }])) }}
    />
  );
}

/** Yearly income by source (stacked bars) against spending plus mortgage (a line). */
export function IncomeChart({ result, height = 300, hideLegend }: { result: Result; height?: number; hideLegend?: boolean }) {
  const ys = result.projection.years;
  const COLORS = useChartColors(), paper = useTheme().palette.background.paper;
  const both = (f: (p: Year['people'][0]) => number) => ys.map((y) => f(y.people[0]) + f(y.people[1]));
  const bar = (label: string, data: number[], color: string) => ({ type: 'bar' as const, label, data, stack: 'i', color, valueFormatter: fmt });
  return (
    <ChartsDataProvider
      height={height}
      xAxis={[{ ...yearAxis(ys.map((y) => y.year)), scaleType: 'band' }]}
      yAxis={[moneyAxis]}
      series={[
        bar('Employment', both((p) => p.employment), COLORS.employment),
        bar('CPP', both((p) => p.cpp), COLORS.cpp),
        bar('OAS', both((p) => p.oas), COLORS.oas),
        bar('RRSP / RRIF', both((p) => p.rrspWithdrawal), COLORS.rrsp),
        bar('TFSA', both((p) => p.tfsaWithdrawal), COLORS.tfsa),
        bar('Non-registered', ys.map((y) => y.nonRegWithdrawal), COLORS.nonReg),
        bar('Equity / home', ys.map((y) => y.equity + Math.max(0, y.homeCash)), COLORS.other),
        { type: 'line', label: 'Spending + mortgage', data: ys.map((y) => y.spending + y.mortgagePayment), color: COLORS.spending, valueFormatter: fmt },
      ]}
    >
      <ChartsWrapper legendPosition={{ vertical: 'top', horizontal: 'center' }} sx={legendLines}>
        {!hideLegend && <ChartsLegend />}
        <ChartsSurface sx={gaps(paper)}>
          <BarPlot />
          <LinePlot />
          <ChartsAxis />
          <ChartsAxisHighlight x="band" />
        </ChartsSurface>
        <ChartsTooltip trigger="axis" />
      </ChartsWrapper>
    </ChartsDataProvider>
  );
}

/** Investments over time under each stress test, for overlaying. */
export function stressOverlays(result: Result) {
  const dash = ['#8c564b', '#7f7f7f', '#bcbd22', '#17becf'];
  return STRESS.map((st, i) => ({
    label: st.short, color: dash[i], dashed: true,
    data: project(result.scenario, { id: st.id }).years.map((y) => y.investments),
  }));
}

/** The audit view: every year, and one person's tax for one year by return line. */
export function AuditView({ result, dense, initialYear }: { result: Result; dense?: boolean; initialYear?: number }) {
  const [dollars, setDollars] = useState<'future' | 'today'>('future');
  const ys = result.projection.years;
  const [year, setYear] = useState(initialYear ?? ys.find((y) => y.year >= Math.min(...result.scenario.retire))?.year ?? ys[0].year);
  const [who, setWho] = useState(0);
  const conv = (y: Year, n: number) => (dollars === 'future' ? n * y.inflator : n);
  const cols: [string, (y: Year) => number][] = [
    ...P.flatMap((p, i) => [
      [`${p.name} employment`, (y: Year) => y.people[i].employment],
      [`${p.name} CPP`, (y: Year) => y.people[i].cpp],
      [`${p.name} OAS`, (y: Year) => y.people[i].oas],
      [`${p.name} RRSP/RRIF out`, (y: Year) => y.people[i].rrspWithdrawal],
      [`${p.name} taxable`, (y: Year) => y.people[i].taxable],
      [`${p.name} federal tax`, (y: Year) => y.people[i].federalTax],
      [`${p.name} BC tax`, (y: Year) => y.people[i].bcTax],
      [`${p.name} OAS recovery`, (y: Year) => y.people[i].oasRecovery],
    ] as [string, (y: Year) => number][]),
    ['Spending', (y) => y.spending],
    ['Mortgage paid', (y) => y.mortgagePayment],
    ['RRSP/RRIF', (y) => y.rrsp[0] + y.rrsp[1]],
    ['TFSA', (y) => y.tfsa[0] + y.tfsa[1]],
    ['Non-registered', (y) => y.nonReg],
    ['Investments', (y) => y.investments],
  ];
  const y = ys.find((r) => r.year === year) ?? ys[0];
  const p = y.people[who];
  const lines: [string, number][] = [
    ['T1 line 10100 · Employment income', p.employment],
    ['T1 line 11300 · OAS pension', p.oas],
    ['T1 line 11400 · CPP benefits', p.cpp],
    [p.age >= 65 ? 'T1 line 11500 · RRIF income' : 'T1 line 12900 · RRSP income', p.rrspWithdrawal],
    ['T1 line 20800 · RRSP deduction', 0 - p.rrspContribution],
    ['T1 line 26000 · Taxable income', p.taxable],
    ['Schedule 1 · Net federal tax (T1 line 42000)', p.federalTax],
    ['BC428 · BC tax (T1 line 42800)', p.bcTax],
    ['T1 line 42200 · OAS recovery tax', p.oasRecovery],
  ];
  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
        <ToggleButtonGroup size="small" exclusive value={dollars} onChange={(_, v) => v && setDollars(v)}>
          <ToggleButton value="future">Future dollars</ToggleButton>
          <ToggleButton value="today">Today's dollars</ToggleButton>
        </ToggleButtonGroup>
        <Typography variant="caption" color="text.secondary">Toy figures; the real audit view follows the engine.</Typography>
      </Stack>
      <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: dense ? 320 : 420 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell sx={{ position: 'sticky', left: 0, zIndex: 3, bgcolor: 'background.paper' }}>Year</TableCell>
              {cols.map(([h]) => <TableCell key={h} align="right" sx={{ whiteSpace: 'nowrap' }}>{h}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {ys.map((r) => (
              <TableRow key={r.year} hover selected={r.year === year} onClick={() => setYear(r.year)} sx={{ cursor: 'pointer' }}>
                <TableCell sx={{ position: 'sticky', left: 0, bgcolor: 'background.paper' }}>{r.year}</TableCell>
                {cols.map(([h, f]) => <TableCell key={h} align="right">{money(conv(r, f(r)))}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} sx={{ mb: 1, flexWrap: 'wrap', rowGap: 1 }}>
          <FormControl size="small"><InputLabel>Year</InputLabel>
            <Select label="Year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {ys.map((r) => <MenuItem key={r.year} value={r.year}>{r.year}</MenuItem>)}
            </Select>
          </FormControl>
          <ToggleButtonGroup size="small" exclusive value={who} onChange={(_, v) => v !== null && setWho(v)}>
            {P.map((pp, i) => <ToggleButton key={pp.name} value={i}>{pp.name}</ToggleButton>)}
          </ToggleButtonGroup>
        </Stack>
        <Typography variant="subtitle2">{P[who].name}'s tax for {year}, age {p.age}{p.alive ? '' : ' (deceased)'}</Typography>
        <Table size="small">
          <TableBody>
            {lines.map(([label, n]) => (
              <TableRow key={label}><TableCell>{label}</TableCell><TableCell align="right">{money(conv(y, n))}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Stack>
  );
}

/** Floating bar to flip between variants; ← and → keys too. */
export function Switcher({ variants, current, onChange, children }: { variants: [string, string][]; current: string; onChange: (k: string) => void; children?: React.ReactNode }) {
  const i = Math.max(0, variants.findIndex(([k]) => k === current));
  const go = (d: number) => onChange(variants[(i + d + variants.length) % variants.length][0]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, [contenteditable], [role="slider"], [role="combobox"]')) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <Box sx={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)', zIndex: 2000, bgcolor: '#111', color: '#fff', borderRadius: 4, boxShadow: 6, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', px: 1, py: 0.5, gap: 1, whiteSpace: 'nowrap', width: 'max-content', maxWidth: 'calc(100vw - 16px)' }}>
      <Box component="button" onClick={() => go(-1)} sx={btn} aria-label="Previous variant">←</Box>
      <Typography variant="body2" sx={{ minWidth: { xs: 0, sm: 130 }, textAlign: 'center', fontFamily: 'system-ui' }}>{variants[i][0]} ({variants[i][1]})</Typography>
      <Box component="button" onClick={() => go(1)} sx={btn} aria-label="Next variant">→</Box>
      {children}
    </Box>
  );
}
const btn = { bgcolor: 'transparent', color: 'inherit', border: 0, fontSize: 18, cursor: 'pointer', px: 1 };
