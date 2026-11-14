// PROTOTYPE, throw away. Four variants of exploring and comparing scenarios, switched with ?variant=.
// Toy engine and a fictional household; nothing here is the real engine or real figures.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert, CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { Switcher } from './shared';
import { VariantA } from './VariantA';
import { VariantB } from './VariantB';
import { VariantC } from './VariantC';
import { VariantD } from './VariantD';

const VARIANTS: [string, string][] = [['A', 'Workspace'], ['B', 'Side by side'], ['C', 'Explorer grid'], ['D', 'Timeline']];
const VIEWS: Record<string, () => React.ReactElement> = { A: VariantA, B: VariantB, C: VariantC, D: VariantD };

function App() {
  // #B, or ?variant=B: an artifact link keeps only a plain hash.
  const [v, setV] = useState(() => location.hash.slice(1) || new URLSearchParams(location.search).get('variant') || 'A');
  const change = (k: string) => {
    try { history.replaceState(null, '', `#${k}`); } catch { /* sandboxed frame */ }
    setV(k); scrollTo(0, 0);
  };
  const View = VIEWS[v] ?? VariantA;
  return (
    <>
      <Alert severity="info" sx={{ borderRadius: 0, py: 0 }}>Prototype: a toy engine and a fictional household. Figures are illustrative only.</Alert>
      <View key={v} />
      <Switcher variants={VARIANTS} current={v} onChange={change} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider theme={createTheme()}><CssBaseline /><App /></ThemeProvider>,
);
