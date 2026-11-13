// PROTOTYPE, throw away. Variant C, "Explorer grid": pick two levers as axes and see the headline for
// every combination at once; click a cell to load that scenario, save the interesting ones to a tray.
import { useDeferredValue, useState } from 'react';
import {
  Box, Button, Chip, Dialog, DialogContent, DialogTitle, FormControl, InputLabel, MenuItem, Paper, Select, Stack,
  ToggleButton, ToggleButtonGroup, Typography, useMediaQuery,
} from '@mui/material';
import { project, run, savedScenarios, solveSpending, STRESS, type Scenario, type StressId } from './toyEngine';
import { DISCRETE, selected } from './discreteLevers';
import { AuditView, BalancesChart, headlineText, money, moneyCompact, summary } from './shared';

const STEP = 100; // detail rounding; cells round to $1k
const AXES = DISCRETE.filter((l) => l.key !== 'solveFor');

export function VariantC() {
  const [s, setS] = useState<Scenario>(savedScenarios[0]);
  const [xKey, setX] = useState('both');
  const [yKey, setY] = useState('cpp');
  const [layer, setLayer] = useState<StressId | 'central'>('central');
  const [tray, setTray] = useState<Scenario[]>([]);
  const [audit, setAudit] = useState(false);
  const phone = useMediaQuery('(max-width:600px)');
  const ds = useDeferredValue(s);
  const X = AXES.find((l) => l.key === xKey)!, Y = AXES.find((l) => l.key === yKey)!;
  const stress = { id: layer === 'central' ? null : layer };
  const solving = ds.solveFor === 'spending';

  const grid = Y.choices.map((yc) => X.choices.map((xc) => {
    const cs = xc.apply(yc.apply(ds));
    if (solving) return { cs, value: solveSpending(cs, stress), runsOut: null as number | null };
    const p = project(cs, stress);
    return { cs, value: p.lasts ? 1 : 0, runsOut: p.runsOutYear };
  }));
  const values = grid.flat().map((c) => c.value);
  const lo = Math.min(...values), hi = Math.max(...values);
  const shade = (c: (typeof grid)[0][0]) => {
    if (!solving) return c.runsOut === null ? 'hsl(130 45% 80%)' : `hsl(${Math.max(0, (c.runsOut - 2060) * 2)} 70% 82%)`;
    const t = hi === lo ? 1 : (c.value - lo) / (hi - lo);
    return `hsl(${t * 130} 55% ${86 - t * 10}%)`;
  };
  const r = run(ds);
  const here = (cs: Scenario) => JSON.stringify(cs) === JSON.stringify(ds);

  return (
    <Box sx={{ p: 2, pb: tray.length ? 18 : 10 }}>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1.5, mb: 2, alignItems: 'center' }}>
        <ToggleButtonGroup size="small" exclusive value={s.solveFor === 'date' ? 'spending' : s.solveFor} onChange={(_, v) => v && setS({ ...s, solveFor: v })}>
          <ToggleButton value="spending">Solve for spending</ToggleButton>
          <ToggleButton value="none">Neither</ToggleButton>
        </ToggleButtonGroup>
        <FormControl size="small" sx={{ minWidth: 180 }}><InputLabel>Across</InputLabel>
          <Select label="Across" value={xKey} onChange={(e) => setX(e.target.value)}>{AXES.filter((l) => l.key !== yKey).map((l) => <MenuItem key={l.key} value={l.key}>{l.label}</MenuItem>)}</Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 180 }}><InputLabel>Down</InputLabel>
          <Select label="Down" value={yKey} onChange={(e) => setY(e.target.value)}>{AXES.filter((l) => l.key !== xKey).map((l) => <MenuItem key={l.key} value={l.key}>{l.label}</MenuItem>)}</Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 180 }}><InputLabel>Show</InputLabel>
          <Select label="Show" value={layer} onChange={(e) => setLayer(e.target.value as StressId | 'central')}>
            <MenuItem value="central">Central assumptions</MenuItem>
            {STRESS.map((st) => <MenuItem key={st.id} value={st.id}>Stress: {st.short}</MenuItem>)}
          </Select>
        </FormControl>
      </Stack>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        {solving ? 'Sustainable spending, today\'s dollars' : `Does ${money(ds.spending)} a year last?`}{layer !== 'central' && ` — ${STRESS.find((st) => st.id === layer)!.label}`}
      </Typography>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table" sx={{ borderCollapse: 'separate', borderSpacing: 3, fontSize: phone ? 12 : 14 }}>
          <thead><tr><Box component="th" sx={{ textAlign: 'left', fontWeight: 400, color: 'text.secondary', pr: 1 }}>{Y.label} ↓ · {X.label} →</Box>{X.choices.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead>
          <tbody>
            {grid.map((row, yi) => (
              <tr key={Y.choices[yi].label}>
                <Box component="th" sx={{ textAlign: 'right', pr: 1, whiteSpace: 'nowrap' }}>{Y.choices[yi].label}</Box>
                {row.map((c, xi) => (
                  <Box component="td" key={xi} onClick={() => setS(c.cs)} title="Load this scenario"
                    sx={{ bgcolor: shade(c), px: phone ? 0.75 : 1.5, py: 1, textAlign: 'center', cursor: 'pointer', borderRadius: 1, whiteSpace: 'nowrap', outline: here(c.cs) ? '3px solid #111' : 'none', '&:hover': { outline: '2px solid #555' } }}>
                    {solving ? moneyCompact(Math.round(c.value / 1000) * 1000) : c.runsOut === null ? '✓' : c.runsOut}
                  </Box>
                ))}
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>

      <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 400 }}>{summary(r, STEP)}</Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mt: 1 }}>
          <Box sx={{ minWidth: 240 }}>
            <Typography variant="h4">{headlineText(r.headline, STEP)}</Typography>
            <Typography variant="body2">{r.projection.lasts ? `Lasts to ${r.projection.lastDeath}` : `Runs out ${r.projection.runsOutYear}`}</Typography>
            <Typography variant="body2">Lowest {money(r.projection.lowest.amount, STEP)} in {r.projection.lowest.year}</Typography>
            <Typography variant="body2">Left {money(r.projection.leftAtEnd, STEP)}, {moneyCompact(r.projection.leftAtEndRrsp)} untaxed</Typography>
            <Typography variant="overline" sx={{ mt: 1, display: 'block' }}>Stress tests</Typography>
            {r.stress.map((x) => <Typography key={x.id} variant="body2">{STRESS.find((st) => st.id === x.id)!.short}: {headlineText(x.headline, STEP)}</Typography>)}
            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
              <Button variant="contained" size="small" onClick={() => setTray([...tray, { ...s, id: crypto.randomUUID(), name: `#${tray.length + 1}` }])}>Save to tray</Button>
              <Button size="small" onClick={() => setAudit(true)}>Year by year</Button>
            </Stack>
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}><BalancesChart result={r} height={260} /></Box>
        </Stack>
        <Typography variant="overline" sx={{ mt: 1, display: 'block' }}>Other levers</Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
          {AXES.filter((l) => l.key !== xKey && l.key !== yKey && !(l.key === 'spending' && solving) && !(l.key === 'both' && (xKey === 'alex' || xKey === 'sam' || yKey === 'alex' || yKey === 'sam'))).map((l) => {
            const k = selected(l, s);
            return (
              <FormControl key={l.key} size="small" sx={{ minWidth: 150 }}><InputLabel>{l.label}</InputLabel>
                <Select label={l.label} value={k} onChange={(e) => setS(l.choices[e.target.value as number].apply(s))} renderValue={(v) => (v === -1 ? 'custom' : l.choices[v as number].label)}>
                  {l.choices.map((ch, j) => <MenuItem key={ch.label} value={j}>{ch.label}</MenuItem>)}
                </Select>
              </FormControl>
            );
          })}
        </Stack>
      </Paper>

      {tray.length > 0 && (
        <Paper elevation={8} sx={{ position: 'fixed', left: 0, right: 0, bottom: 0, p: 1.5, pb: 8, zIndex: 10, overflowX: 'auto' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="overline" sx={{ mr: 1 }}>Tray</Typography>
            {tray.map((t) => {
              const tr = run(t);
              return <Chip key={t.id} onClick={() => setS(t)} onDelete={() => setTray(tray.filter((x) => x !== t))} label={`${t.name}: ${t.retire.join('/')} · ${headlineText(tr.headline, 1000)} · worst stress ${headlineText(tr.stress.map((x) => x.headline).sort((a, b) => (a.kind === 'spending' && b.kind === 'spending' ? a.value - b.value : 0))[0], 1000)}`} />;
            })}
          </Stack>
        </Paper>
      )}
      <Dialog open={audit} onClose={() => setAudit(false)} fullScreen={phone} maxWidth="lg" fullWidth>
        <DialogTitle>Year by year <Button onClick={() => setAudit(false)} sx={{ float: 'right' }}>Close</Button></DialogTitle>
        <DialogContent><AuditView result={r} /></DialogContent>
      </Dialog>
    </Box>
  );
}
