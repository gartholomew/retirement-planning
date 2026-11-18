// PROTOTYPE, throw away. Sharing round: three ways to share and open a household link, switched with #A to #C
// (or ?variant=), hosted in the workspace and guided steps decided in "Entering the household profile".
// Links are really compressed and encrypted, so their length is real. Toy engine and fictional households; nothing is saved.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert, Box, Button, Chip, CssBaseline, Paper, Stack, ThemeProvider, Typography } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { Switcher } from './shared';
import { VariantA } from './VariantA';
import { ProfileA } from './ProfileA';
import { SharingA } from './SharingA';
import { SharingB } from './SharingB';
import { SharingC } from './SharingC';
import { IDENTITIES, makeTheme, type Mode } from './themes';
import { household, savedScenarios, type Scenario } from './toyEngine';
import {
  balanceAgeMonths, blankProfile, check, exampleProfile, keyLabel, OLD_AFTER_MONTHS, staleKeys, staleSummary, stampPositions, who, ymText,
  type Profile, type YM,
} from './profileModel';
import { DAY, deriveKey, isPrompt, makeLink, noBackup, readLink, when, type Backup, type Key, type Opened } from './sharing';
import { NoHouseholdLink, RemoveDialog, type Ctx, type Incoming } from './sharingParts';

const VARIANTS: [string, string][] = [['A', 'Share dialog'], ['B', 'Household menu'], ['C', 'Backup drawer']];
const SHARING: Record<string, (p: { ctx: Ctx }) => ReactNode> = { A: SharingA, B: SharingB, C: SharingC };
const START = new Date(2026, 10, 18, 21, 40).getTime(), LOADED = Date.now();
const ymOf = (ms: number): YM => { const d = new Date(ms); return { year: d.getFullYear(), month: d.getMonth() + 1 }; };
type Screen = 'start' | 'entry' | 'workspace';
type EntryMode = 'setup' | 'edit' | 'balances';

// Simulated links: the partner's and another household's passphrases are shown in the bar so they can be typed.
const PASS = { partner: 'tidal-copper-lantern', other: 'harbour-violet-nine' };
const demoKeys: Partial<Record<keyof typeof PASS, Promise<Key>>> = {};
const demoKey = (k: keyof typeof PASS) => (demoKeys[k] ??= deriveKey(PASS[k], k === 'partner' ? 'cGFydG5lci1zYWx0LTAxNg' : 'b3RoZXItaG91c2Utc2FsdA'));

function App() {
  const firstHash = location.hash.slice(1);
  const [v, setV] = useState(() => (!firstHash.startsWith('h=') && firstHash) || new URLSearchParams(location.search).get('variant') || 'A');
  const [mode, setMode] = useState<Mode>(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [offset, setOffset] = useState(0); // simulated days passed, in ms
  const now = useMemo(() => ymOf(START + offset), [offset]);
  const clock = () => START + offset + (Date.now() - LOADED);
  const [profile, setProfile] = useState<Profile>(blankProfile);
  const [scenarios, setScenarios] = useState<Scenario[]>(savedScenarios);
  const [wsKey, setWsKey] = useState(0);
  const [example, setExample] = useState(false);
  const [hasHousehold, setHasHousehold] = useState(false);
  const [screen, setScreen] = useState<Screen>('start');
  const [entry, setEntry] = useState<EntryMode>('setup');
  const [showState, setShowState] = useState(false);
  const [deviceKey, setDeviceKey] = useState<Key | null>(null);
  const [backup, setBackup] = useState<Backup>(noBackup);
  const [lastLink, setLastLink] = useState<string | null>(null);
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [shareRequest, setShareRequest] = useState(0);
  const [justSetUp, setJustSetUp] = useState(false);
  const [pad, setPad] = useState(false);

  const issues = check(profile, now);
  const needed = Object.keys(issues.needed);
  const markChanged = () => { if (example) return; const t = clock(); setBackup((b) => ({ ...b, changedAt: t, unsharedSince: b.unsharedSince ?? t })); };
  const markShared = (link: string) => { setLastLink(link); setBackup((b) => ({ ...b, sharedAt: clock(), unsharedSince: null })); };
  const save = (next: Profile, stamp: string[]) => {
    const p = stampPositions(next, stamp, now);
    if (JSON.stringify(p) !== JSON.stringify(profile)) markChanged();
    setProfile(p); return p;
  };
  // prototype: the toy engine reads its own household, so borrow the entered names and birth years for its labels.
  profile.people.forEach((x, i) => { if (x.name.trim()) household.people[i].name = x.name.trim(); if (x.born) household.people[i].born = x.born.year; });

  const linkOf = (p: Profile, list: Scenario[], k: Key, schema?: number) => makeLink(p, list, k, now, clock(), { padChars: pad ? 1500 : 0, schema });
  const clearAddress = () => { try { history.replaceState(null, '', `${location.pathname}${location.search}#${v}`); } catch { /* sandboxed frame */ } };
  const adopt = (r: Extract<Opened, { kind: 'ok' }>) => {
    setProfile(r.payload.profile); setScenarios(r.payload.scenarios); setWsKey((n) => n + 1); setDeviceKey(r.key);
    setBackup({ sharedAt: r.payload.madeAt, changedAt: r.payload.madeAt, unsharedSince: null });
    setHasHousehold(true); setExample(false); setIncoming(null); setScreen('workspace');
  };
  const arrive = async (link: string, passphrase?: string) => {
    setBusy(true);
    const result = await readLink(link, deviceKey, passphrase);
    setBusy(false);
    if (result.kind !== 'newer') clearAddress(); // a link from a newer version stays in the address bar, so Reload opens it
    if (result.kind === 'ok' && !hasHousehold) adopt(result); else setIncoming({ link, result });
  };
  const arriveRef = useRef(arrive);
  arriveRef.current = arrive;
  useEffect(() => {
    const read = () => { if (location.hash.startsWith('#h=')) arriveRef.current(location.href); };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);

  const simulate = async (kind: string) => {
    const base = hasHousehold ? profile : exampleProfile();
    const partnerKey = deviceKey ?? (await demoKey('partner'));
    const partner = () => linkOf(
      { ...base, balanceDate: now, people: [base.people[0], { ...base.people[1], tfsa: (base.people[1].tfsa ?? 0) + 4_000 }] },
      [...scenarios, { ...scenarios[0], id: crypto.randomUUID(), name: `${who(base, 1)} part-time to 2045`, phasedYears: [0, 5] }], partnerKey,
    );
    let link: string;
    if (kind === 'last') link = lastLink!;
    else if (kind === 'partner') link = await partner();
    else if (kind === 'other') {
      const o = exampleProfile(); o.people[0].name = 'Jordan'; o.people[1].name = 'Riley';
      link = await linkOf(o, savedScenarios, await demoKey('other'));
    } else if (kind === 'damaged') link = (lastLink ?? (await partner())).slice(0, -40);
    else link = await linkOf(base, scenarios, partnerKey, 2);
    arrive(link);
  };

  const remove = () => {
    setRemoving(false); setProfile(blankProfile()); setScenarios(savedScenarios); setWsKey((n) => n + 1); setDeviceKey(null);
    setBackup(noBackup); setHasHousehold(false); setExample(false); setIncoming(null); setJustSetUp(false); setScreen('start');
  };
  const openEntry = (m: EntryMode) => { setEntry(m); setScreen('entry'); };
  const change = (k: string) => {
    try { history.replaceState(null, '', `#${k}`); } catch { /* sandboxed frame */ }
    setV(k); setJustSetUp(false); setShareRequest(0);
  };
  const start = (ex: boolean) => {
    setProfile(ex ? exampleProfile() : blankProfile()); setExample(ex);
    if (ex) setScreen('workspace'); else openEntry('setup');
  };

  const age = balanceAgeMonths(profile, now), stale = staleKeys(profile);
  const old = profile.balanceDate != null && age > OLD_AFTER_MONTHS;
  const chip = (
    <Chip
      size="small" sx={{ ml: 1 }} color={old || stale.length ? 'warning' : 'default'} variant={old || stale.length ? 'filled' : 'outlined'} onClick={() => openEntry('balances')}
      label={!profile.balanceDate ? 'No balances yet' : `${old ? `Balances updated ${age} months ago` : `Balances updated ${ymText(profile.balanceDate, false)}`}${stale.length ? ' · some older' : ''}`}
    />
  );
  const workspace = (topRight: ReactNode, banners?: ReactNode) => (
    <>
      {example && (
        <Alert severity="info" sx={{ borderRadius: 0 }} action={<Button size="small" onClick={() => start(false)}>Set up the household</Button>}>
          This is the example household. It's fictional, and edits aren't saved.
        </Alert>
      )}
      {(old || stale.length > 0) && (
        <Alert severity="warning" sx={{ borderRadius: 0 }} action={<Button size="small" onClick={() => openEntry('balances')}>Update balances</Button>}>
          {old && `Balances were last updated in ${ymText(profile.balanceDate)}, ${age} months ago. `}
          {staleSummary(profile)}
        </Alert>
      )}
      {banners}
      <VariantA
        key={wsKey} profile={profile} now={now} topRight={topRight} initialSaved={scenarios} onSavedChange={(l) => { setScenarios(l); markChanged(); }}
        blocked={needed.length ? `Results need ${needed.map((k) => keyLabel(profile, k)).join(', ')}. Add them under Household.` : undefined}
      />
    </>
  );
  const ctx: Ctx = {
    profile, scenarios, backup, nowMs: clock(), now, example, deviceKey, setDeviceKey,
    makeLink: () => linkOf(profile, scenarios, deviceKey!), markShared,
    incoming, busy, passphraseForIncoming: (p) => { if (incoming) arrive(incoming.link, p); },
    replace: () => { const r = incoming?.result; if (r?.kind === 'ok') adopt(r); }, keep: () => setIncoming(null),
    askRemove: () => setRemoving(true), shareRequest, openEntry, balancesChip: chip,
    justSetUp, doneSetUp: () => setJustSetUp(false), workspace,
  };

  let page;
  if (incoming && !hasHousehold) {
    page = <NoHouseholdLink result={incoming.result} busy={busy} onPassphrase={(p) => arrive(incoming.link, p)} onCancel={() => setIncoming(null)} />;
  } else if (screen === 'start') {
    page = (
      <Box sx={{ minHeight: '80vh', display: 'grid', placeItems: 'center', p: 2 }}>
        <Paper variant="outlined" sx={{ p: 4, maxWidth: 520 }}>
          <Typography variant="h4" gutterBottom>Retirement planner</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>When can each of us stop working, and how much can we spend? Everything entered stays in this browser.</Typography>
          <Stack spacing={1.5}>
            <Button variant="contained" size="large" onClick={() => start(false)}>Set up the household</Button>
            <Button variant="outlined" size="large" onClick={() => start(true)}>Explore the example household</Button>
          </Stack>
        </Paper>
      </Box>
    );
  } else if (screen === 'entry') {
    page = (
      <ProfileA
        key={entry} profile={profile} save={save} now={now} mode={entry}
        onDone={() => { if (entry === 'setup') { setHasHousehold(true); setJustSetUp(true); } setScreen('workspace'); }}
        finishLabel={v === 'B' ? 'Next: lock and back up' : undefined}
        footer={v === 'A' && entry === 'edit' && !example ? <Button color="error" onClick={() => setRemoving(true)}>Remove this household from this browser</Button> : undefined}
      />
    );
  } else {
    const Sharing = SHARING[v] ?? SharingA;
    page = <Sharing key={v} ctx={ctx} />;
  }

  const t = clock();
  const opt = (value: string, label: string, disabled = false) => <option value={value} disabled={disabled}>{label}</option>;
  return (
    <ThemeProvider theme={makeTheme(IDENTITIES[0], mode, 'blue')}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CssBaseline />
        <Alert severity="info" sx={{ borderRadius: 0, py: 0 }}>
          Prototype: ways to share and open a household link. Links are really compressed and encrypted, so their length is real. Every figure is invented, and nothing is saved.
        </Alert>
        {page}
        <RemoveDialog
          open={removing} onClose={() => setRemoving(false)} onRemove={remove} backup={backup} scenarioCount={scenarios.length}
          onShareFirst={() => { setRemoving(false); setScreen('workspace'); setShareRequest((n) => n + 1); }}
        />
        {showState && (
          <Box component="pre" sx={{ position: 'fixed', top: 40, right: 8, zIndex: 2100, width: 380, maxHeight: '60vh', overflow: 'auto', m: 0, p: 1, fontSize: 11, bgcolor: '#111', color: '#cfe', borderRadius: 1 }}>
            {JSON.stringify({
              today: when(t), hasHousehold, example, deviceKey: deviceKey ? `salt ${deviceKey.salt}` : null,
              sharedAt: backup.sharedAt && when(backup.sharedAt), changedAt: backup.changedAt && when(backup.changedAt),
              unsharedSince: backup.unsharedSince && when(backup.unsharedSince), prompt: hasHousehold && isPrompt(backup, t),
              lastLinkChars: lastLink?.length ?? null, incoming: incoming?.result.kind ?? null, scenarios: scenarios.map((s) => s.name), needed,
            }, null, 1)}
          </Box>
        )}
        <Switcher variants={VARIANTS} current={v} onChange={change}>
          <span style={{ fontSize: 13 }}>{new Date(t).toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          {([['+1 day', 1], ['+1 wk', 7], ['+1 mo', 30]] as const).map(([l, d]) => <button key={l} onClick={() => setOffset(offset + d * DAY)} style={bar}>{l}</button>)}
          <select value="" onChange={(e) => e.target.value && simulate(e.target.value)} aria-label="Simulate a link arriving" style={bar}>
            {opt('', 'A link arrives…')}
            {opt('last', `Our last link${deviceKey ? '' : ' (our passphrase)'}`, !lastLink)}
            {opt('partner', `Partner's newer link${deviceKey ? '' : ` (passphrase ${PASS.partner})`}`)}
            {opt('other', `Another household's (passphrase ${PASS.other})`)}
            {opt('damaged', 'A cut-off link')}
            {opt('newer', 'From a newer version')}
          </select>
          <button onClick={() => setPad(!pad)} style={bar}>{pad ? '✓ ' : ''}Big household</button>
          <button onClick={() => setMode(mode === 'light' ? 'dark' : 'light')} style={bar}>{mode === 'light' ? '☾ Dark' : '☀ Light'}</button>
          <button onClick={() => setShowState(!showState)} style={bar}>State</button>
          <button onClick={remove} style={bar}>Start over</button>
        </Switcher>
      </LocalizationProvider>
    </ThemeProvider>
  );
}

// The switcher stays off-theme so it never reads as part of the design being judged.
const bar = { background: '#111', color: '#fff', border: '1px solid #555', borderRadius: 99, padding: '2px 8px', font: 'inherit', fontSize: 13, cursor: 'pointer' };

createRoot(document.getElementById('root')!).render(<App />);
