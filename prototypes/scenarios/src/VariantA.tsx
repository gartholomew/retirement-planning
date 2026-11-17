// PROTOTYPE, throw away. Variant A, "Workspace": continuous sliders beside live results;
// one scenario at a time, compared against a pinned baseline (dashed line + deltas).
import { useDeferredValue, useState } from 'react';
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Button, Chip, Divider, Drawer, Fab, FormControl, InputLabel,
  MenuItem, Paper, Select, Slider, Stack, Tab, Tabs, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import { household, realReturn, run, savedScenarios, STRESS, type Headline, type Scenario } from './toyEngine';
import { AuditView, BalancesChart, headlineText, IncomeChart, money, pct, summary } from './shared';

const STEP = 100; // display rounding in this variant
const P = household.people;

function Lever({ label, value, text, min, max, step = 1, onChange, disabled }: {
  label: string; value: number; text: string; min: number; max: number; step?: number; onChange: (v: number) => void; disabled?: boolean;
}) {
  return (
    <Box sx={{ opacity: disabled ? 0.5 : 1 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
        <Typography variant="body2">{label}</Typography>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{text}</Typography>
      </Stack>
      <Slider size="small" value={value} min={min} max={max} step={step} disabled={disabled} onChange={(_, v) => onChange(v as number)} />
    </Box>
  );
}

function delta(h: Headline, base: Headline | undefined) {
  if (!base) return null;
  if (h.kind === 'spending' && base.kind === 'spending') {
    const d = Math.round((h.value - base.value) / STEP) * STEP;
    return d === 0 ? 'same as baseline' : `${d > 0 ? '▲' : '▼'} ${money(Math.abs(d))} vs baseline`;
  }
  if (h.kind === 'date' && base.kind === 'date' && h.value && base.value) {
    const d = h.value[0] - base.value[0];
    return d === 0 ? 'same as baseline' : `${Math.abs(d)} years ${d < 0 ? 'earlier' : 'later'} than baseline`;
  }
  return null;
}

export function VariantA() {
  const [saved, setSaved] = useState(savedScenarios);
  const [s, setS] = useState<Scenario>(savedScenarios[0]);
  const [baselineId, setBaselineId] = useState('');
  const [audit, setAudit] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const phone = useMediaQuery('(max-width:900px)');
  const theme = useTheme();
  const r = run(useDeferredValue(s));
  const baseScenario = saved.find((x) => x.id === baselineId);
  const base = baseScenario ? run(baseScenario) : null;
  const set = (patch: Partial<Scenario>) => setS({ ...s, ...patch });
  const setPair = <K extends 'retire' | 'cppAge' | 'oasAge' | 'phasedYears'>(k: K, i: number, v: number) => {
    const pair = [...s[k]] as [number, number]; pair[i] = v; set({ [k]: pair } as Partial<Scenario>);
  };
  const savedVersion = saved.find((x) => x.id === s.id);
  const modified = JSON.stringify(savedVersion) !== JSON.stringify(s);

  const levers = (
    <Stack spacing={1.5} sx={{ p: 2 }}>
      <Typography variant="overline">Solve for</Typography>
      <ToggleButtonGroup size="small" exclusive fullWidth value={s.solveFor} onChange={(_, v) => v && set({ solveFor: v })}>
        <ToggleButton value="spending">Spending</ToggleButton>
        <ToggleButton value="date">Date</ToggleButton>
        <ToggleButton value="none">Neither</ToggleButton>
      </ToggleButtonGroup>
      <Lever label="Retirement spending" value={r.scenario.spending} text={s.solveFor === 'spending' ? 'solved' : money(s.spending)} min={30_000} max={150_000} step={1_000} disabled={s.solveFor === 'spending'} onChange={(v) => set({ spending: v })} />
      {P.map((p, i) => (
        <Box key={p.name}>
          <Divider sx={{ my: 1 }}><Typography variant="overline">{p.name}</Typography></Divider>
          <Lever label="Retirement date" value={r.scenario.retire[i]} text={s.solveFor === 'date' ? `solved: ${r.scenario.retire[i]}` : `${s.retire[i]} (age ${s.retire[i] - p.born})`} min={2030} max={2055} disabled={s.solveFor === 'date'} onChange={(v) => setPair('retire', i, v)} />
          <Lever label="Part-time after" value={s.phasedYears[i]} text={s.phasedYears[i] ? `${s.phasedYears[i]} years` : 'none'} min={0} max={10} onChange={(v) => setPair('phasedYears', i, v)} />
          <Lever label="CPP starts at" value={s.cppAge[i]} text={String(s.cppAge[i])} min={60} max={70} onChange={(v) => setPair('cppAge', i, v)} />
          <Lever label="OAS starts at" value={s.oasAge[i]} text={String(s.oasAge[i])} min={65} max={70} onChange={(v) => setPair('oasAge', i, v)} />
        </Box>
      ))}
      <Divider><Typography variant="overline">Household</Typography></Divider>
      <Lever label="Equity payout" value={s.equity} text={s.equity ? `${money(s.equity)} in ${s.equityYear}` : 'none'} min={0} max={500_000} step={10_000} onChange={(v) => set({ equity: v })} />
      {s.equity > 0 && <Lever label="Payout year" value={s.equityYear} text={String(s.equityYear)} min={2026} max={2040} onChange={(v) => set({ equityYear: v })} />}
      <FormControl size="small"><InputLabel>The home</InputLabel>
        <Select label="The home" value={s.home} onChange={(e) => set({ home: e.target.value as Scenario['home'] })}>
          <MenuItem value="keep">Keep it</MenuItem><MenuItem value="payoff">Pay off the mortgage</MenuItem><MenuItem value="downsize">Downsize</MenuItem>
        </Select>
      </FormControl>
      {s.home !== 'keep' && <Lever label={s.home === 'payoff' ? 'Pay off in' : 'Downsize in'} value={s.homeYear} text={String(s.homeYear)} min={2027} max={2065} onChange={(v) => set({ homeYear: v })} />}
      <Accordion disableGutters variant="outlined">
        <AccordionSummary>Assumptions</AccordionSummary>
        <AccordionDetails>
          <Lever label="Investment return (PAG 2026: 4.8%)" value={s.returnPct} text={`${pct(s.returnPct)} · ${pct(realReturn(s))} real`} min={1} max={9} step={0.1} onChange={(v) => set({ returnPct: v })} />
          <Lever label="Inflation (PAG 2026: 2.1%)" value={s.inflationPct} text={pct(s.inflationPct)} min={0} max={6} step={0.1} onChange={(v) => set({ inflationPct: v })} />
          <Lever label="Survivor spending" value={s.survivorPct} text={`${s.survivorPct}% of the couple's`} min={50} max={100} onChange={(v) => set({ survivorPct: v })} />
        </AccordionDetails>
      </Accordion>
    </Stack>
  );

  const pr = r.projection;
  const results = (
    <Stack spacing={2}>
      <Typography variant="h6" sx={{ fontWeight: 400 }}>{summary(r, STEP)}</Typography>
      <Paper className="headline-card" variant="outlined" sx={{ p: 2 }}>
        <Typography variant="overline">{s.solveFor === 'spending' ? 'Sustainable spending' : s.solveFor === 'date' ? 'Earliest retirement date' : 'Does the money last?'}</Typography>
        <Typography variant="h3">{headlineText(r.headline, STEP)}</Typography>
        {base && <Typography color="text.secondary">{delta(r.headline, base.headline) ?? `baseline: ${headlineText(base.headline, STEP)}`}</Typography>}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.5, sm: 3 }} sx={{ mt: 1 }}>
          <Typography variant="body2">{pr.lasts ? `Lasts to ${pr.lastDeath}` : `Runs out ${pr.runsOutYear}`}</Typography>
          <Typography variant="body2">Lowest {money(pr.lowest.amount, STEP)} in {pr.lowest.year}</Typography>
          <Typography variant="body2">Left at end {money(pr.leftAtEnd, STEP)} ({money(pr.leftAtEndRrsp, STEP)} untaxed RRSP/RRIF), before estate costs</Typography>
        </Stack>
        {r.requiredReturn !== null && (
          <Typography variant="body2" sx={{ mt: 1 }}>Required return {pct(r.requiredReturn, 2)} ({pct(realReturn({ ...s, returnPct: r.requiredReturn }), 2)} real) vs assumed {pct(s.returnPct)}</Typography>
        )}
        <Stack direction="row" sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
          {r.stress.map((x) => (
            <Chip key={x.id} variant="outlined" label={`${STRESS.find((st) => st.id === x.id)!.short}: ${headlineText(x.headline, STEP)}`} title={STRESS.find((st) => st.id === x.id)!.label} />
          ))}
        </Stack>
      </Paper>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography variant="body2">Compare with</Typography>
        <Select size="small" value={baselineId} displayEmpty onChange={(e) => setBaselineId(e.target.value)}>
          <MenuItem value="">nothing</MenuItem>
          {saved.filter((x) => x.id !== s.id).map((x) => <MenuItem key={x.id} value={x.id}>{x.name}</MenuItem>)}
        </Select>
      </Stack>
      <Paper variant="outlined" sx={{ p: 1 }}>
        <Typography variant="subtitle2" sx={{ px: 1 }}>Investments and mortgage, today's dollars</Typography>
        <BalancesChart result={r} overlays={base ? [{ label: `Baseline: ${baseScenario!.name}`, data: base.projection.years.map((y) => y.investments), color: theme.palette.text.secondary, dashed: true }] : []} />
      </Paper>
      <Paper variant="outlined" sx={{ p: 1 }}>
        <Typography variant="subtitle2" sx={{ px: 1 }}>Income by source against spending, today's dollars</Typography>
        <IncomeChart result={r} />
      </Paper>
      <Button variant="outlined" onClick={() => setAudit(!audit)}>{audit ? 'Hide' : 'Show'} year by year</Button>
      {audit && <AuditView result={r} />}
    </Stack>
  );

  return (
    <Box>
      <Stack className="app-band" direction="row" sx={{ alignItems: 'center', borderBottom: 1, borderColor: 'divider', px: 1, flexWrap: 'wrap' }}>
        <Tabs value={savedVersion ? s.id : false} onChange={(_, id) => setS(saved.find((x) => x.id === id)!)} variant="scrollable" sx={{ flex: 1, minWidth: 0 }}>
          {saved.map((x) => <Tab key={x.id} value={x.id} label={x.id === s.id && modified ? `${x.name} •` : x.name} />)}
        </Tabs>
        {modified && savedVersion && <Button size="small" onClick={() => setSaved(saved.map((x) => (x.id === s.id ? s : x)))}>Save</Button>}
        <Button size="small" onClick={() => {
          // No prompt(): artifact viewers block it.
          const copy = { ...s, id: crypto.randomUUID(), name: `Scenario ${saved.length + 1}` };
          setSaved([...saved, copy]); setS(copy);
        }}>Save as new</Button>
      </Stack>
      {phone ? (
        <Box sx={{ p: 2, pb: 12 }}>
          {results}
          <Fab variant="extended" color="primary" onClick={() => setDrawer(true)} sx={{ position: 'fixed', right: 16, bottom: 120 }}>Levers</Fab>
          <Drawer anchor="bottom" open={drawer} onClose={() => setDrawer(false)} slotProps={{ paper: { sx: { maxHeight: '75vh' } } }}>{levers}</Drawer>
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: '340px 1fr', alignItems: 'start' }}>
          <Box sx={{ position: 'sticky', top: 0, maxHeight: '100vh', overflowY: 'auto', borderRight: 1, borderColor: 'divider' }}>{levers}</Box>
          <Box sx={{ p: 2, pb: 10, minWidth: 0 }}>{results}</Box>
        </Box>
      )}
    </Box>
  );
}
