// PROTOTYPE, throw away. Round 3: candidate looks on layout A, switched with #O and #J to #N (or ?variant=);
// any chart colour scheme can be put on any look.
// Toy engine and a fictional household; nothing here is the real engine or real figures.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert, CssBaseline, ThemeProvider } from '@mui/material';
import { Switcher } from './shared';
import { VariantA } from './VariantA';
import { ProfileFormSample } from './ProfileFormSample';
import { IDENTITIES, makeTheme, SCHEMES, type Mode } from './themes';

const VARIANTS: [string, string][] = IDENTITIES.map((i) => [i.key, i.name]);

function App() {
  // #B, or ?variant=B: an artifact link keeps only a plain hash.
  const [v, setV] = useState(() => location.hash.slice(1) || new URLSearchParams(location.search).get('variant') || 'A');
  const [mode, setMode] = useState<Mode>(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [schemeKey, setSchemeKey] = useState(''); // '' = the look's own chart colours
  const [form, setForm] = useState(false);
  const change = (k: string) => {
    try { history.replaceState(null, '', `#${k}`); } catch { /* sandboxed frame */ }
    setV(k);
  };
  const id = IDENTITIES.find((i) => i.key === v) ?? IDENTITIES[0];
  return (
    <ThemeProvider theme={makeTheme(id, mode, schemeKey || id.scheme)}>
      <CssBaseline />
      <Alert severity="info" sx={{ borderRadius: 0, py: 0 }}>Prototype: candidate looks on a toy engine and a fictional household. Figures are illustrative only.</Alert>
      <VariantA />
      <ProfileFormSample open={form} onClose={() => setForm(false)} />
      <Switcher variants={VARIANTS} current={id.key} onChange={change}>
        <select value={schemeKey} onChange={(e) => setSchemeKey(e.target.value)} aria-label="Chart colours" style={{ ...bar, maxWidth: 170 }}>
          <option value="">Own chart colours ({SCHEMES[id.scheme].name.split(' · ')[1]})</option>
          {Object.entries(SCHEMES).map(([k, sc]) => <option key={k} value={k}>{sc.name}</option>)}
        </select>
        <button onClick={() => setMode(mode === 'light' ? 'dark' : 'light')} style={bar}>{mode === 'light' ? '☾ Dark' : '☀ Light'}</button>
        <button onClick={() => setForm(true)} style={bar}>Form</button>
      </Switcher>
    </ThemeProvider>
  );
}

// The switcher stays off-theme so it never reads as part of the design being judged.
const bar = { background: '#111', color: '#fff', border: '1px solid #555', borderRadius: 99, padding: '2px 8px', font: 'inherit', fontSize: 13, cursor: 'pointer' };

createRoot(document.getElementById('root')!).render(<App />);
