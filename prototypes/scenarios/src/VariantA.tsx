// PROTOTYPE, throw away. Variant A, "Workspace": continuous sliders beside live results;
// one scenario at a time, compared against a pinned baseline (dashed line + deltas).
// Household-profile round: hosts the profile entry variants (a Household button or tab), reads who is retired, and
// swaps the old equity lever and home select for the equity payout and prepayment forms.
import { useDeferredValue, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Button, Chip, Dialog, DialogActions, DialogTitle, Drawer, Fab, InputBase, Link,
  Menu, MenuItem, Paper, Select, Slider, Stack, Tab, Tabs, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import { freshScenario, household, realReturn, run, savedScenarios, STRESS, type Headline, type Scenario } from './toyEngine';
import { AuditView, BalancesChart, headlineText, IncomeChart, money, pct, summary } from './shared';
import { EquityPayoutForm, PrepaymentsForm, type Payout, type Prepayment } from './scenarioLists';
import type { Profile, YM } from './profileModel';
import { NumField } from './profileFields';

const PAG = 'https://institutpf.org/en/projection-assumption-guidelines';

const STEP = 100; // display rounding in this variant
const P = household.people;

/** A slider with a number field beside it; `text` shows instead of the field while the lever is solved or off. */
function Lever({ label, source, value, text, min, max, step = 1, onChange, disabled, prefix, unit, width }: {
  label: string; source?: ReactNode; value: number; text?: string; min: number; max: number; step?: number; onChange: (v: number) => void;
  disabled?: boolean; prefix?: string; unit?: string; width?: number; // sharing round: 44 for two-digit years and ages, 58 for calendar years
}) {
  return (
    <Box sx={{ opacity: disabled ? 0.5 : 1 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
        <Typography variant="body2">{label}{source && <> {source}</>}</Typography>
        {disabled ? <Typography variant="body2" sx={{ fontWeight: 600 }}>{text}</Typography> : (
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <NumField bare label={label} prefix={prefix} value={value} width={(width ?? (prefix ? 112 : 76)) + 14} stepper={{ step, min, max }} onChange={(v) => v != null && onChange(Math.min(max, Math.max(min, v)))} />
            {unit && <Typography variant="caption" color="text.secondary">{unit}</Typography>}
          </Stack>
        )}
      </Stack>
      <Slider size="small" value={value} min={min} max={max} step={step} disabled={disabled} onChange={(_, v) => onChange(v as number)} />
    </Box>
  );
}

const Chevron = () => <Box component="span" aria-hidden sx={{ fontSize: 14, lineHeight: 1 }}>▾</Box>;
/** A lever group that folds away, open by default. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Accordion disableGutters defaultExpanded elevation={0} sx={{ bgcolor: 'transparent', borderTop: 1, borderColor: 'divider', '&::before': { display: 'none' } }}>
      <AccordionSummary expandIcon={<Chevron />} sx={{ px: 0, minHeight: 40, '& .MuiAccordionSummary-content': { my: 0.5 } }}>
        <Typography variant="overline">{title}</Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 0, pt: 0 }}><Stack spacing={1.5}>{children}</Stack></AccordionDetails>
    </Accordion>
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

export function VariantA({ profile, now, topRight, householdTab, householdSelected, onHouseholdTab, blocked, initialSaved, onSavedChange }: {
  profile: Profile; now: YM; topRight?: ReactNode; householdTab?: ReactNode; householdSelected?: boolean;
  onHouseholdTab?: (selected: boolean) => void; blocked?: string; initialSaved?: Scenario[]; onSavedChange?: (list: Scenario[]) => void;
}) {
  const [saved, setSavedState] = useState(initialSaved ?? savedScenarios);
  // Sharing round: scenarios save as they change, and travel in the plan link, so main hears of every save.
  const setSaved = (list: Scenario[]) => { setSavedState(list); onSavedChange?.(list); };
  const [prepayments, setPrepayments] = useState<Prepayment[]>([]);
  const [payoutWho, setPayoutWho] = useState(0);
  const [s, setS] = useState<Scenario>(saved[0]);
  const [baselineId, setBaselineId] = useState('');
  const [audit, setAudit] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [leversOpen, setLeversOpen] = useState(true);
  const phone = useMediaQuery('(max-width:900px)');
  const theme = useTheme();
  const r = run(useDeferredValue(s));
  const baseScenario = saved.find((x) => x.id === baselineId);
  const base = baseScenario ? run(baseScenario) : null;
  const set = (patch: Partial<Scenario>) => { const next = { ...s, ...patch }; setS(next); setSaved(saved.map((x) => (x.id === next.id ? next : x))); };
  const setPair = <K extends 'retire' | 'cppAge' | 'oasAge' | 'phasedYears'>(k: K, i: number, v: number) => {
    const pair = [...s[k]] as [number, number]; pair[i] = v; set({ [k]: pair } as Partial<Scenario>);
  };
  // Each tab's menu: rename in place (Enter or leaving the field saves, Esc cancels, blank keeps the name), duplicate, delete.
  const [menu, setMenu] = useState<{ el: HTMLElement; id: string } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Scenario | null>(null);
  const escaped = useRef(false);
  const rename = (id: string, name: string) => {
    setRenaming(null);
    if (escaped.current || !name.trim()) { escaped.current = false; return; }
    setSaved(saved.map((x) => (x.id === id ? { ...x, name: name.trim() } : x)));
    if (s.id === id) setS({ ...s, name: name.trim() });
  };
  const duplicate = (x: Scenario) => {
    const copy = { ...x, id: crypto.randomUUID(), name: `${x.name} (copy)` }, i = saved.indexOf(x);
    setSaved([...saved.slice(0, i + 1), copy, ...saved.slice(i + 1)]); setS(copy);
  };
  const deleteScenario = (x: Scenario) => {
    const i = saved.indexOf(x), list = saved.filter((y) => y !== x);
    setSaved(list); setDeleting(null);
    if (s.id === x.id) setS(list[Math.max(0, i - 1)]);
    if (baselineId === x.id) setBaselineId('');
  };
  const byId = (id: string) => saved.find((x) => x.id === id)!;
  const addScenario = () => {
    let n = saved.length + 1;
    while (saved.some((x) => x.name === `Scenario ${n}`)) n++;
    const x = freshScenario(`Scenario ${n}`);
    setSaved([...saved, x]); setS(x); setRenaming(x.id);
  };
  // No scrolling inside the levers panel: it rides up with the page until its last lever shows, then stays put.
  const panel = useRef<HTMLDivElement>(null);
  const [stickTop, setStickTop] = useState(0);
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const fit = () => setStickTop(Math.min(0, window.innerHeight - el.offsetHeight));
    const ro = new ResizeObserver(fit);
    ro.observe(el); addEventListener('resize', fit); fit();
    return () => { ro.disconnect(); removeEventListener('resize', fit); };
  }, [phone, leversOpen, blocked, householdSelected]);

  const levers = (
    <Stack spacing={1.5} sx={{ p: 2 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="overline">Solve for</Typography>
        {!phone && <Button size="small" aria-label="Hide levers" onClick={() => setLeversOpen(false)}>«</Button>}
      </Stack>
      <ToggleButtonGroup size="small" exclusive fullWidth value={s.solveFor} onChange={(_, v) => v && set({ solveFor: v })}>
        <ToggleButton value="spending">Spending</ToggleButton>
        <ToggleButton value="date" disabled={profile.people.every((x) => x.retired)}>Date</ToggleButton>
        <ToggleButton value="none">Neither</ToggleButton>
      </ToggleButtonGroup>
      <Lever label="Retirement spending" prefix="$" value={r.scenario.spending} text="solved" min={30_000} max={150_000} step={1_000} disabled={s.solveFor === 'spending'} onChange={(v) => set({ spending: v })} />
      {P.map((p, i) => (
        <Group key={i} title={p.name}>
          {profile.people[i].retired
            ? <Typography variant="body2" color="text.secondary">Retired from career job: no retirement date to choose.</Typography>
            : <Lever label="Retirement date" width={58} value={r.scenario.retire[i]} text={`solved: ${r.scenario.retire[i]}`} unit={`age ${s.retire[i] - p.born}`} min={2030} max={2055} disabled={s.solveFor === 'date'} onChange={(v) => setPair('retire', i, v)} />}
          <Lever label={profile.people[i].retired ? 'Part-time for' : 'Part-time after'} value={s.phasedYears[i]} unit={profile.people[i].retired ? 'more years' : 'years'} width={44} min={0} max={10} onChange={(v) => setPair('phasedYears', i, v)} />
          <Lever label="CPP starts at" value={s.cppAge[i]} width={44} min={60} max={70} onChange={(v) => setPair('cppAge', i, v)} />
          <Lever label="OAS starts at" value={s.oasAge[i]} width={44} min={65} max={70} onChange={(v) => setPair('oasAge', i, v)} />
        </Group>
      ))}
      {(profile.mortgage || profile.people.some((x) => x.shares)) && <Group title="One-time events">
      <EquityPayoutForm profile={profile} now={now} value={s.equity ? { who: payoutWho, year: s.equityYear, amount: s.equity } : null}
        onChange={(v: Payout | null) => { if (v) setPayoutWho(v.who); set({ equity: v?.amount ?? 0, equityYear: v?.year ?? s.equityYear }); }} />
      <PrepaymentsForm profile={profile} now={now} inflationPct={s.inflationPct} list={prepayments} onChange={setPrepayments} />
      </Group>}
      <Accordion disableGutters variant="outlined">
        <AccordionSummary expandIcon={<Chevron />}>Assumptions</AccordionSummary>
        <AccordionDetails>
          <Lever label="Investment return" source={<>(<Link href={PAG} target="_blank" rel="noreferrer">PAG 2026</Link>: 4.8%)</>} value={s.returnPct} unit={`% · ${pct(realReturn(s))} real`} min={1} max={9} step={0.1} onChange={(v) => set({ returnPct: v })} />
          <Lever label="Inflation" source={<>(<Link href={PAG} target="_blank" rel="noreferrer">PAG 2026</Link>: 2.1%)</>} value={s.inflationPct} unit="%" min={0} max={6} step={0.1} onChange={(v) => set({ inflationPct: v })} />
          <Lever label="Survivor spending" value={s.survivorPct} unit="% of the couple's" min={50} max={100} onChange={(v) => set({ survivorPct: v })} />
        </AccordionDetails>
      </Accordion>
    </Stack>
  );

  const pr = r.projection;
  const results = (
    <Stack spacing={2}>
      <Typography variant="h6" sx={{ fontWeight: 400 }}>{summary(r, STEP)}</Typography>
      <Paper className="headline-card" variant="outlined" sx={{ p: 2 }}>
        <Typography variant="overline">{s.solveFor === 'spending' ? 'Sustainable retirement spending' : s.solveFor === 'date' ? 'Earliest retirement date' : 'Does the money last?'}</Typography>
        <Typography variant="h3">{r.headline.kind === 'none' ? (r.headline.lasts ? 'Yup.' : 'Nope.') : headlineText(r.headline, STEP)}</Typography>
        {base && <Typography color="text.secondary">{delta(r.headline, base.headline) ?? `baseline: ${headlineText(base.headline, STEP)}`}</Typography>}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.5, sm: 3 }} sx={{ mt: 1 }}>
          <Typography variant="body2">{pr.lasts ? `Lasts to ${pr.lastDeath}` : `Runs out: ${pr.runsOutYear}`}</Typography>
          <Typography variant="body2">Lowest: {money(pr.lowest.amount, STEP)} in {pr.lowest.year}</Typography>
          <Typography variant="body2">Left at end: {money(pr.leftAtEnd, STEP)} ({money(pr.leftAtEndRrsp, STEP)} untaxed RRSP/RRIF), before estate costs</Typography>
        </Stack>
        {r.requiredReturn !== null && (
          <Typography variant="body2" sx={{ mt: 1 }}>Required return: {pct(r.requiredReturn, 2)} ({pct(realReturn({ ...s, returnPct: r.requiredReturn }), 2)} real) vs assumed {pct(s.returnPct)}</Typography>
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
        <Typography variant="subtitle2" sx={{ px: 1 }}>Investments and mortgage (today's dollars)</Typography>
        <BalancesChart result={r} overlays={base ? [{ label: `Baseline: ${baseScenario!.name}`, data: base.projection.years.map((y) => y.investments), color: theme.palette.text.secondary, dashed: true }] : []} />
      </Paper>
      <Paper variant="outlined" sx={{ p: 1 }}>
        <Typography variant="subtitle2" sx={{ px: 1 }}>Income by source against spending (today's dollars)</Typography>
        <IncomeChart result={r} />
      </Paper>
      <Button variant="outlined" onClick={() => setAudit(!audit)}>{audit ? 'Hide' : 'Show'} year by year</Button>
      {audit && <AuditView result={r} />}
    </Stack>
  );

  return (
    <Box>
      <Stack className="app-band" direction="row" sx={{ alignItems: 'center', borderBottom: 1, borderColor: 'divider', px: 1, flexWrap: 'wrap' }}>
        <Tabs value={householdSelected ? 'household' : s.id} variant="scrollable" sx={{ flex: 1, minWidth: 0 }}
          onChange={(_, id) => { if (id === 'new') return addScenario(); onHouseholdTab?.(id === 'household'); if (id !== 'household') setS(saved.find((x) => x.id === id)!); }}>
          {householdTab && <Tab value="household" label="Household" />}
          {saved.map((x) => (
            <Tab key={x.id} value={x.id} component="div" disableRipple={renaming === x.id} label={renaming === x.id ? (
              <InputBase
                autoFocus defaultValue={x.name} onFocus={(e) => e.target.select()} onClick={(e) => e.stopPropagation()} onBlur={(e) => rename(x.id, e.target.value)}
                onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { escaped.current = true; e.currentTarget.blur(); } }}
                inputProps={{ 'aria-label': 'Scenario name', size: Math.max(8, x.name.length) }} sx={{ font: 'inherit', borderBottom: 1, borderColor: 'primary.main' }}
              />
            ) : (
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <span>{x.name}</span>
                <Box component="span" role="button" aria-label={`Options for ${x.name}`} sx={{ px: 0.5, borderRadius: 1, '&:hover': { bgcolor: 'action.hover' } }}
                  onClick={(e) => { e.stopPropagation(); setMenu({ el: e.currentTarget, id: x.id }); }}>▾</Box>
              </Stack>
            )} />
          ))}
          <Tab value="new" label="+" aria-label="New scenario" sx={{ minWidth: 48, fontSize: 20 }} />
        </Tabs>
        <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)} disableRestoreFocus>
          <MenuItem onClick={() => { setRenaming(menu!.id); setMenu(null); }}>Rename</MenuItem>
          <MenuItem onClick={() => { duplicate(byId(menu!.id)); setMenu(null); }}>Duplicate</MenuItem>
          <MenuItem disabled={saved.length < 2} sx={{ color: 'error.main' }} onClick={() => { setDeleting(byId(menu!.id)); setMenu(null); }}>Delete…</MenuItem>
        </Menu>
        <Dialog open={!!deleting} onClose={() => setDeleting(null)} maxWidth="xs">
          <DialogTitle>Delete “{deleting?.name}”?</DialogTitle>
          <DialogActions><Button onClick={() => setDeleting(null)}>Cancel</Button><Button color="error" variant="contained" onClick={() => deleteScenario(deleting!)}>Delete</Button></DialogActions>
        </Dialog>
        {topRight}
      </Stack>
      {householdSelected ? householdTab : blocked ? (
        <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="text.secondary">{blocked}</Typography></Box>
      ) : phone ? (
        <Box sx={{ p: 2, pb: 12 }}>
          {results}
          <Fab variant="extended" color="primary" onClick={() => setDrawer(true)} sx={{ position: 'fixed', right: 16, bottom: 120 }}>Levers</Fab>
          <Drawer anchor="bottom" open={drawer} onClose={() => setDrawer(false)} slotProps={{ paper: { sx: { maxHeight: '75vh' } } }}>{levers}</Drawer>
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: leversOpen ? '340px 1fr' : '48px 1fr', alignItems: 'start' }}>
          <Box ref={panel} sx={{ position: 'sticky', top: stickTop, pb: 8, borderRight: 1, borderColor: 'divider' }}> {/* pb: room for the prototype's bar */}
            {leversOpen ? levers : <Button onClick={() => setLeversOpen(true)} aria-label="Show levers" sx={{ minWidth: 0, width: '100%', mt: 1 }}>»</Button>}
          </Box>
          <Box sx={{ p: 2, pb: 10, minWidth: 0 }}>{results}</Box>
        </Box>
      )}
    </Box>
  );
}
