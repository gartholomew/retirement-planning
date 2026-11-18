// PROTOTYPE, throw away. Household-profile round: three ways to enter the household profile, switched with #A to #C
// (or ?variant=), hosted in the workspace from "Exploring and comparing scenarios", in the look from "Visual identity".
// Toy engine and fictional households; nothing here is the real engine or real figures, and nothing is saved.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert, Box, Button, Chip, CssBaseline, Divider, Paper, Stack, ThemeProvider, Typography } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { Switcher } from './shared';
import { VariantA } from './VariantA';
import { ProfileA } from './ProfileA';
import { ProfileB } from './ProfileB';
import { ProfileC } from './ProfileC';
import { IDENTITIES, makeTheme, type Mode } from './themes';
import { household } from './toyEngine';
import {
  balanceAgeMonths, blankProfile, check, exampleProfile, keyLabel, OLD_AFTER_MONTHS, staleKeys, staleSummary, stampPositions, ymText,
  type Profile, type YM,
} from './profileModel';

const VARIANTS: [string, string][] = [['A', 'Guided steps'], ['B', 'One sheet'], ['C', 'Household tab']];
const CLOCKS: YM[] = [{ year: 2026, month: 11 }, { year: 2027, month: 3 }, { year: 2027, month: 9 }];
type Screen = 'start' | 'entry' | 'workspace';
type EntryMode = 'setup' | 'edit' | 'balances';

function App() {
  // #B, or ?variant=B: an artifact link keeps only a plain hash.
  const [v, setV] = useState(() => location.hash.slice(1) || new URLSearchParams(location.search).get('variant') || 'A');
  const [mode, setMode] = useState<Mode>(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [now, setNow] = useState(CLOCKS[0]);
  const [profile, setProfile] = useState<Profile>(blankProfile);
  const [example, setExample] = useState(false);
  const [screen, setScreen] = useState<Screen>('start');
  const [entry, setEntry] = useState<EntryMode>('setup');
  const [householdTab, setHouseholdTab] = useState(false); // variant C only
  const [balancesRequest, setBalancesRequest] = useState(0);
  const [showState, setShowState] = useState(false);

  const issues = check(profile, now);
  const needed = Object.keys(issues.needed);
  const save = (next: Profile, stamp: string[]) => { const p = stampPositions(next, stamp, now); setProfile(p); return p; };
  // prototype: the toy engine reads its own household, so borrow the entered names and birth years for its labels.
  profile.people.forEach((x, i) => { if (x.name.trim()) household.people[i].name = x.name.trim(); if (x.born) household.people[i].born = x.born.year; });

  const openEntry = (m: EntryMode) => {
    if (v === 'C') { setHouseholdTab(true); setScreen('workspace'); if (m === 'balances') setBalancesRequest((n) => n + 1); return; }
    setEntry(m); setScreen('entry');
  };
  const change = (k: string) => {
    try { history.replaceState(null, '', `#${k}`); } catch { /* sandboxed frame */ }
    setV(k);
    // Keep the place: an entry screen in A or B is the Household tab in C, and back.
    if (k === 'C' && screen === 'entry') { setScreen('workspace'); setHouseholdTab(true); }
    if (k !== 'C' && screen === 'workspace' && householdTab) { setHouseholdTab(false); setEntry(needed.length ? 'setup' : 'edit'); setScreen('entry'); }
  };
  const start = (ex: boolean) => {
    setProfile(ex ? exampleProfile() : blankProfile()); setExample(ex); setHouseholdTab(false);
    if (ex) setScreen('workspace'); else if (v === 'C') { setScreen('workspace'); setHouseholdTab(true); } else { setEntry('setup'); setScreen('entry'); }
  };

  const age = balanceAgeMonths(profile, now), stale = staleKeys(profile);
  const old = profile.balanceDate != null && age > OLD_AFTER_MONTHS;
  const chip = (
    <Chip
      size="small" sx={{ ml: 1 }} color={old || stale.length ? 'warning' : 'default'} variant={old || stale.length ? 'filled' : 'outlined'} onClick={() => openEntry('balances')}
      label={!profile.balanceDate ? 'No balances yet' : `${old ? `Balances updated ${age} months ago` : `Balances updated ${ymText(profile.balanceDate, false)}`}${stale.length ? ' · some older' : ''}`}
    />
  );

  let page;
  if (screen === 'start') {
    page = (
      <Box sx={{ minHeight: '80vh', display: 'grid', placeItems: 'center', p: 2 }}>
        <Paper variant="outlined" sx={{ p: 4, maxWidth: 520 }}>
          <Typography variant="h4" gutterBottom>Retirement planner</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>When can each of us stop working, and how much can we spend? Everything we enter stays in this browser.</Typography>
          <Stack spacing={1.5}>
            <Button variant="contained" size="large" onClick={() => start(false)}>Set up our household</Button>
            <Button variant="outlined" size="large" onClick={() => start(true)}>Explore the example household</Button>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>Have a household link? Open it on this device instead.</Typography>
        </Paper>
      </Box>
    );
  } else if (screen === 'entry' && v !== 'C') {
    const Entry = v === 'B' ? ProfileB : ProfileA;
    page = <Entry key={`${v}-${entry}`} profile={profile} save={save} now={now} mode={entry} onDone={() => setScreen('workspace')} />;
  } else {
    page = (
      <>
        {example && (
          <Alert severity="info" sx={{ borderRadius: 0 }} action={<Button size="small" onClick={() => start(false)}>Set up our household</Button>}>
            This is the example household. It's fictional, and edits aren't saved.
          </Alert>
        )}
        {(old || stale.length > 0) && !(v === 'C' && householdTab) && (
          <Alert severity="warning" sx={{ borderRadius: 0 }} action={<Button size="small" onClick={() => openEntry('balances')}>Update balances</Button>}>
            {old && `Balances were last updated in ${ymText(profile.balanceDate)}, ${age} months ago. `}
            {staleSummary(profile)}
          </Alert>
        )}
        <VariantA
          profile={profile} now={now}
          topRight={<><Divider orientation="vertical" flexItem sx={{ mx: 1, my: 1 }} />{v !== 'C' && <Button size="small" variant="outlined" onClick={() => openEntry('edit')}>Household</Button>}{chip}</>}
          householdTab={v === 'C' ? <ProfileC profile={profile} save={save} now={now} balancesRequest={balancesRequest} /> : undefined}
          householdSelected={v === 'C' && householdTab} onHouseholdTab={setHouseholdTab}
          blocked={needed.length ? `Results need ${needed.map((k) => keyLabel(profile, k)).join(', ')}. Add them under Household.` : undefined}
        />
      </>
    );
  }

  return (
    <ThemeProvider theme={makeTheme(IDENTITIES[0], mode, 'blue')}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CssBaseline />
        <Alert severity="info" sx={{ borderRadius: 0, py: 0 }}>Prototype: ways to enter the household profile, on a toy engine. Every figure is invented, and nothing is saved.</Alert>
        {page}
        {showState && (
          <Box component="pre" sx={{ position: 'fixed', top: 40, right: 8, zIndex: 2100, width: 360, maxHeight: '60vh', overflow: 'auto', m: 0, p: 1, fontSize: 11, bgcolor: '#111', color: '#cfe', borderRadius: 1 }}>
            {JSON.stringify({ needed, errors: issues.errors, stale, ...profile, people: profile.people.map((x) => ({ ...x, record: x.record ? `${x.record.split('\n').length} lines` : '' })) }, null, 1)}
          </Box>
        )}
        <Switcher variants={VARIANTS} current={v} onChange={change}>
          <select value={CLOCKS.indexOf(now)} onChange={(e) => setNow(CLOCKS[Number(e.target.value)])} aria-label="Pretend today is" style={bar}>
            {CLOCKS.map((c, i) => <option key={i} value={i}>Today: {ymText(c, false)}</option>)}
          </select>
          <button onClick={() => setMode(mode === 'light' ? 'dark' : 'light')} style={bar}>{mode === 'light' ? '☾ Dark' : '☀ Light'}</button>
          <button onClick={() => setShowState(!showState)} style={bar}>State</button>
          <button onClick={() => setScreen('start')} style={bar}>Start over</button>
        </Switcher>
      </LocalizationProvider>
    </ThemeProvider>
  );
}

// The switcher stays off-theme so it never reads as part of the design being judged.
const bar = { background: '#111', color: '#fff', border: '1px solid #555', borderRadius: 99, padding: '2px 8px', font: 'inherit', fontSize: 13, cursor: 'pointer' };

createRoot(document.getElementById('root')!).render(<App />);
