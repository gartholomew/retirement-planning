// PROTOTYPE, throw away. Variant D, "Timeline": every lever with a date is a marker on a shared year axis,
// lined up with the chart below; stress tests are dashed lines on that chart; click a year to audit it.
import { useDeferredValue, useState } from 'react';
import {
  Box, Drawer, FormControl, InputLabel, MenuItem, Paper, Select, Slider, Stack, ToggleButton, ToggleButtonGroup,
  Typography, useMediaQuery,
} from '@mui/material';
import { household, realReturn, run, savedScenarios, STRESS, THIS_YEAR, type Scenario } from './toyEngine';
import { AuditView, BalancesChart, headlineText, money, pct, stressOverlays, summary } from './shared';

const STEP = 1; // display rounding in this variant: exact dollars
const P = household.people;
const END = Math.max(...P.map((p) => p.born + p.planningAge)) + 5; // + the longer-life stress test
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const decades = Array.from({ length: 7 }, (_, i) => 2030 + i * 10).filter((y) => y <= END).map((y) => ({ value: y, label: String(y) }));

export function VariantD() {
  const [s, setS] = useState<Scenario>(savedScenarios[1]);
  const [ghostId, setGhostId] = useState('');
  const [auditYear, setAuditYear] = useState<number | null>(null);
  const phone = useMediaQuery('(max-width:600px)');
  const LABEL = phone ? 76 : 130;
  const r = run(useDeferredValue(s));
  const ghost = savedScenarios.find((x) => x.id === ghostId);
  const set = (patch: Partial<Scenario>) => setS({ ...s, ...patch });
  const pair = (k: 'retire' | 'cppAge' | 'oasAge' | 'phasedYears', i: number, v: number) => {
    const next = [...s[k]] as [number, number]; next[i] = v; return { [k]: next } as Partial<Scenario>;
  };

  const lane = (label: string, slider: React.ReactNode, extra?: React.ReactNode) => (
    <Stack direction="row" sx={{ alignItems: 'center', minHeight: 40 }}>
      <Box sx={{ width: LABEL, flexShrink: 0, pr: 1 }}>
        <Typography variant="body2" sx={{ fontSize: phone ? 11 : 14, lineHeight: 1.2 }}>{label}</Typography>
        {extra}
      </Box>
      <Box sx={{ flex: 1, mr: '10px', minWidth: 0 }}>{slider}</Box>
    </Stack>
  );
  const yearSlider = (value: number | number[], onChange: (v: number | number[]) => void, color: 'primary' | 'secondary' | 'success' | 'warning', disabled = false, marks: { value: number; label: string }[] = []) => (
    <Slider size="small" min={THIS_YEAR} max={END} value={value} color={color} disabled={disabled} disableSwap
      marks={marks} valueLabelDisplay="auto" onChange={(_, v) => onChange(v)} sx={{ py: 1, '& .MuiSlider-markLabel': { fontSize: 10, top: 20 } }} />
  );

  return (
    <Box sx={{ p: 2, pb: 10 }}>
      <Typography variant="h6" sx={{ fontWeight: 400 }}>{summary(r, STEP)}</Typography>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, my: 1.5, alignItems: 'baseline' }}>
        <Typography variant="h4">{headlineText(r.headline, STEP)}</Typography>
        <Typography variant="body2">{r.projection.lasts ? `Lasts to ${r.projection.lastDeath}` : `Runs out ${r.projection.runsOutYear}`} · lowest {money(r.projection.lowest.amount, STEP)} in {r.projection.lowest.year} · left {money(r.projection.leftAtEnd, STEP)} ({money(r.projection.leftAtEndRrsp, STEP)} untaxed)</Typography>
        {r.requiredReturn !== null && <Typography variant="body2">Required return {pct(r.requiredReturn, 2)} vs {pct(s.returnPct)}</Typography>}
      </Stack>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1.5, mb: 2, alignItems: 'center' }}>
        <ToggleButtonGroup size="small" exclusive value={s.solveFor} onChange={(_, v) => v && set({ solveFor: v })}>
          <ToggleButton value="spending">Solve spending</ToggleButton><ToggleButton value="date">Solve date</ToggleButton><ToggleButton value="none">Neither</ToggleButton>
        </ToggleButtonGroup>
        <Box sx={{ width: 220, opacity: s.solveFor === 'spending' ? 0.5 : 1 }}>
          <Typography variant="caption">Retirement spending: {s.solveFor === 'spending' ? 'solved' : money(s.spending)}</Typography>
          <Slider size="small" min={30_000} max={150_000} step={1_000} value={r.scenario.spending} disabled={s.solveFor === 'spending'} onChange={(_, v) => set({ spending: v as number })} />
        </Box>
        <Typography variant="caption">Return {pct(s.returnPct)} ({pct(realReturn(s))} real) · inflation {pct(s.inflationPct)} · PAG 2026 · survivor {s.survivorPct}%</Typography>
      </Stack>

      <Paper variant="outlined" sx={{ p: 1 }}>
        {P.map((p, i) => {
          const death = { value: p.born + p.planningAge, label: `† ${p.planningAge}` };
          const retire = r.scenario.retire[i];
          return (
            <Box key={p.name} sx={{ borderBottom: 1, borderColor: 'divider', pb: 0.5 }}>
              {lane(`${p.name}: career → part-time`, yearSlider([retire, retire + s.phasedYears[i]], (v) => {
                const [a, b] = v as number[];
                set({ ...pair('retire', i, clamp(a, 2028, 2060)), ...pair('phasedYears', i, clamp(b - a, 0, 10)) });
              }, 'primary', s.solveFor === 'date', [death, ...(i === 0 ? decades : [])]))}
              {lane(`${p.name}: CPP at ${s.cppAge[i]}`, yearSlider(p.born + s.cppAge[i], (v) => set(pair('cppAge', i, clamp((v as number) - p.born, 60, 70))), 'success'))}
              {lane(`${p.name}: OAS at ${s.oasAge[i]}`, yearSlider(p.born + s.oasAge[i], (v) => set(pair('oasAge', i, clamp((v as number) - p.born, 65, 70))), 'success'))}
            </Box>
          );
        })}
        {lane('Home', yearSlider(s.homeYear, (v) => set({ homeYear: clamp(v as number, 2027, 2065) }), 'warning', s.home === 'keep'),
          <Select variant="standard" size="small" value={s.home} onChange={(e) => set({ home: e.target.value as Scenario['home'] })} sx={{ fontSize: 12 }}>
            <MenuItem value="keep">keep</MenuItem><MenuItem value="payoff">pay off</MenuItem><MenuItem value="downsize">downsize</MenuItem>
          </Select>)}
        {lane('Equity payout', yearSlider(s.equityYear, (v) => set({ equityYear: clamp(v as number, 2026, 2040) }), 'secondary', s.equity === 0),
          <Select variant="standard" size="small" value={s.equity} onChange={(e) => set({ equity: Number(e.target.value) })} sx={{ fontSize: 12 }}>
            {[0, 100_000, 250_000].map((n) => <MenuItem key={n} value={n}>{n ? money(n) : 'none'}</MenuItem>)}
          </Select>)}
        <BalancesChart
          result={r}
          height={phone ? 240 : 320}
          onYearClick={setAuditYear}
          overlays={[...stressOverlays(r), ...(ghost ? [{ label: `Ghost: ${ghost.name}`, data: run(ghost).projection.years.map((y) => y.investments), color: '#aaa' }] : [])]}
          hideLegend={phone}
          axisWidth={LABEL}
        />
        <Box sx={{ pl: `${LABEL}px` }}>
          <Typography variant="caption" color="text.secondary">Click any year to audit it. Dashed: investments under each stress test.</Typography>
        </Box>
      </Paper>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 2 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="overline">Stress tests</Typography>
          {r.stress.map((x) => <Typography key={x.id} variant="body2">{STRESS.find((st) => st.id === x.id)!.label}: <b>{headlineText(x.headline, STEP)}</b></Typography>)}
        </Box>
        <FormControl size="small" sx={{ minWidth: 220 }}><InputLabel>Ghost another scenario</InputLabel>
          <Select label="Ghost another scenario" value={ghostId} onChange={(e) => setGhostId(e.target.value)}>
            <MenuItem value="">none</MenuItem>
            {savedScenarios.filter((x) => x.id !== s.id).map((x) => <MenuItem key={x.id} value={x.id}>{x.name}</MenuItem>)}
          </Select>
        </FormControl>
      </Stack>

      <Drawer anchor={phone ? 'bottom' : 'right'} open={auditYear !== null} onClose={() => setAuditYear(null)} slotProps={{ paper: { sx: { width: phone ? 'auto' : 720, maxHeight: phone ? '85vh' : undefined, p: 2 } } }}>
        <Typography variant="h6" sx={{ mb: 1 }}>{auditYear}</Typography>
        {auditYear !== null && <AuditView key={auditYear} result={r} initialYear={auditYear} dense />}
      </Drawer>
    </Box>
  );
}
