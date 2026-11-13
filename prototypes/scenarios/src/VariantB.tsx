// PROTOTYPE, throw away. Variant B, "Side by side": scenarios are columns of a table, every lever a
// few discrete choices, results and stress tests as rows; the chosen column's charts sit below.
import { useDeferredValue, useState } from 'react';
import {
  Box, Button, InputBase, MenuItem, Paper, Select, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Tabs, Typography,
} from '@mui/material';
import { LineChart } from '@mui/x-charts/LineChart';
import { run, savedScenarios, STRESS, type Headline, type Result, type Scenario } from './toyEngine';
import { DISCRETE, selected } from './discreteLevers';
import { AuditView, BalancesChart, headlineText, IncomeChart, money, moneyCompact, pct, SCENARIO_COLORS, summary } from './shared';

const STEP = 1_000; // display rounding in this variant
const sticky = { position: 'sticky', left: 0, zIndex: 1, bgcolor: 'background.paper', minWidth: 130, maxWidth: 170 } as const;

// Higher is better for spending; earlier is better for dates; lasting beats running out, later beats earlier.
function score(h: Headline) {
  if (h.kind === 'spending') return h.value;
  if (h.kind === 'date') return h.value ? -h.value[0] : -Infinity;
  return h.lasts ? Infinity : (h.runsOutYear ?? 0);
}

export function VariantB() {
  const [cols, setCols] = useState<Scenario[]>(savedScenarios);
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState(0);
  const results: Result[] = useDeferredValue(cols).map(run);
  const update = (i: number, s: Scenario) => setCols(cols.map((c, j) => (j === i ? s : c)));
  const best = (f: (r: Result) => Headline) => Math.max(...results.map((r) => score(f(r))));
  const cell = (i: number) => ({ minWidth: 150, cursor: 'pointer', bgcolor: i === sel ? 'action.selected' : undefined });
  const r = results[Math.min(sel, results.length - 1)];

  const section = (label: string) => (
    <TableRow key={label}><TableCell sx={{ ...sticky, bgcolor: 'grey.100' }}><Typography variant="overline">{label}</Typography></TableCell>
      {cols.map((_, i) => <TableCell key={i} sx={{ bgcolor: 'grey.100' }} />)}</TableRow>
  );
  const headlineRow = (label: string, f: (r: Result) => Headline, bold?: boolean) => {
    const top = best(f);
    return (
      <TableRow key={label}>
        <TableCell sx={sticky}>{label}</TableCell>
        {results.map((res, i) => (
          <TableCell key={i} sx={{ ...cell(i), fontWeight: bold ? 700 : 400, color: score(f(res)) === top && results.length > 1 ? 'success.main' : undefined }} onClick={() => setSel(i)}>
            {headlineText(f(res), STEP)}
          </TableCell>
        ))}
      </TableRow>
    );
  };

  return (
    <Box sx={{ p: 2, pb: 10 }}>
      <Typography variant="h6" sx={{ fontWeight: 400, mb: 2 }}>{summary(r, STEP)}</Typography>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={sticky} />
              {cols.map((c, i) => (
                <TableCell key={c.id} sx={{ ...cell(i), borderTop: 4, borderTopColor: SCENARIO_COLORS[i % 4] }} onClick={() => setSel(i)}>
                  <InputBase value={c.name} onChange={(e) => update(i, { ...c, name: e.target.value })} sx={{ fontWeight: 700, width: '100%' }} />
                  <Stack direction="row">
                    <Button size="small" onClick={() => { setCols([...cols.slice(0, i + 1), { ...c, id: crypto.randomUUID(), name: `${c.name} (copy)` }, ...cols.slice(i + 1)]); setSel(i + 1); }}>Copy</Button>
                    {cols.length > 1 && <Button size="small" color="inherit" onClick={() => { setCols(cols.filter((_, j) => j !== i)); setSel(0); }}>Remove</Button>}
                  </Stack>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {(['Levers', 'Assumptions'] as const).flatMap((group) => [
              section(group),
              ...DISCRETE.filter((l) => l.group === group && l.key !== 'both').map((lever) => (
                <TableRow key={lever.key}>
                  <TableCell sx={sticky}>{lever.label}</TableCell>
                  {cols.map((c, i) => {
                    const solved = (lever.key === 'spending' && c.solveFor === 'spending') || ((lever.key === 'alex' || lever.key === 'sam') && c.solveFor === 'date');
                    const k = selected(lever, c);
                    return (
                      <TableCell key={c.id} sx={cell(i)} onClick={() => setSel(i)}>
                        {solved ? <Typography variant="body2" color="text.secondary">solved</Typography> : (
                          <Select variant="standard" size="small" fullWidth value={k} renderValue={(v) => (v === -1 ? 'custom' : lever.choices[v as number].label)} onChange={(e) => update(i, lever.choices[e.target.value as number].apply(c))}>
                            {lever.choices.map((ch, j) => <MenuItem key={ch.label} value={j}>{ch.label}</MenuItem>)}
                            {k === -1 && <MenuItem value={-1} disabled>custom</MenuItem>}
                          </Select>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              )),
            ])}
            {section('Results, today\'s dollars')}
            {headlineRow('Headline', (x) => x.headline, true)}
            <TableRow><TableCell sx={sticky}>Money lasts?</TableCell>{results.map((x, i) => <TableCell key={i} sx={cell(i)} onClick={() => setSel(i)}>{x.projection.lasts ? `Yes, to ${x.projection.lastDeath}` : `Runs out ${x.projection.runsOutYear}`}</TableCell>)}</TableRow>
            <TableRow><TableCell sx={sticky}>Lowest point</TableCell>{results.map((x, i) => <TableCell key={i} sx={cell(i)} onClick={() => setSel(i)}>{money(x.projection.lowest.amount, STEP)} in {x.projection.lowest.year}</TableCell>)}</TableRow>
            <TableRow><TableCell sx={sticky}>Left at end</TableCell>{results.map((x, i) => <TableCell key={i} sx={cell(i)} onClick={() => setSel(i)}>{money(x.projection.leftAtEnd, STEP)}<Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{moneyCompact(x.projection.leftAtEndRrsp)} untaxed RRSP/RRIF</Typography></TableCell>)}</TableRow>
            {results.some((x) => x.requiredReturn !== null) && (
              <TableRow><TableCell sx={sticky}>Required return</TableCell>{results.map((x, i) => <TableCell key={i} sx={cell(i)} onClick={() => setSel(i)}>{x.requiredReturn === null ? '—' : `${pct(x.requiredReturn, 2)} vs ${pct(x.scenario.returnPct)}`}</TableCell>)}</TableRow>
            )}
            {section('Stress tests')}
            {STRESS.map((st, k) => headlineRow(st.short, (x) => x.stress[k].headline))}
          </TableBody>
        </Table>
      </TableContainer>

      <Paper variant="outlined" sx={{ p: 1, mt: 2 }}>
        <Typography variant="subtitle2" sx={{ px: 1 }}>Investments over time, every scenario, today's dollars</Typography>
        <LineChart
          height={260}
          xAxis={[{ data: results[0].projection.years.map((y) => y.year), scaleType: 'point', valueFormatter: (v: number) => String(v) }]}
          yAxis={[{ valueFormatter: (v: number | null) => (v == null ? '' : moneyCompact(v)), width: 56 }]}
          series={results.map((x, i) => ({ label: cols[i]?.name, data: x.projection.years.map((y) => y.investments), showMark: false, color: SCENARIO_COLORS[i % 4], valueFormatter: (v: number | null) => (v == null ? '' : money(v, STEP)) }))}
        />
      </Paper>

      <Paper variant="outlined" sx={{ mt: 2 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable">
          <Tab label={`${cols[sel]?.name}: balances`} /><Tab label="Income" /><Tab label="Year by year" />
        </Tabs>
        <Box sx={{ p: 1 }}>
          {tab === 0 && <BalancesChart result={r} />}
          {tab === 1 && <IncomeChart result={r} />}
          {tab === 2 && <AuditView result={r} />}
        </Box>
      </Paper>
      <Button sx={{ mt: 2 }} onClick={() => { setCols([...cols, { ...cols[sel], id: crypto.randomUUID(), name: 'New scenario' }]); setSel(cols.length); }}>+ Add scenario</Button>
    </Box>
  );
}
