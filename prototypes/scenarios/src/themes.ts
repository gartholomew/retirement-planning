// PROTOTYPE, throw away. Round 3 of candidate visual identities. Settled so far: Source Sans 3 body with
// Source Serif 4 headings, all-caps button labels, and chart colours grouped by kind ("families").
// Each look is a page palette in light and dark plus a structure (corners, cards, a header band or hero card);
// the chart colours are a separate scheme, swappable from the switcher.
// Fonts are bundled from @fontsource (OFL-1.1), so the page makes no third-party request.
// Every scheme passes the dataviz skill's validator in both modes (adjacent CVD and normal-vision separation
// in the income stack's order, lightness band, chroma floor), and the mortgage line clears each account fill.
// Only blue-to-cyan account families pass: green, warm and violet families differ along the red-green axis,
// which colour-blind vision collapses.
import '@fontsource-variable/source-sans-3/wght.css';
import '@fontsource-variable/source-serif-4/wght.css';
import { alpha, createTheme } from '@mui/material';

export type Mode = 'light' | 'dark';
// Fill order matches the income chart's stack; the three account types also stack on the investments chart.
type Series = { employment: string; cpp: string; oas: string; rrsp: string; tfsa: string; nonReg: string; other: string; mortgage: string };
type Ui = { primary: string; bg: string; paper: string; text: string; text2: string; divider: string; band?: string; hero?: string };
type Style = { radius?: number; cards?: 'outlined' | 'tonal' | 'raised'; band?: boolean; hero?: boolean };

const series = (s: string): Series => {
  const [employment, cpp, oas, rrsp, tfsa, nonReg, other, mortgage] = s.split(' ');
  return { employment, cpp, oas, rrsp, tfsa, nonReg, other, mortgage };
};

export const SCHEMES: Record<string, { name: string; light: Series; dark: Series }> = {
  blue: {
    name: 'Blue accounts · ochre work · plum benefits',
    light: series('#d5a13c #8c467e #d387c2 #5637a7 #0486d3 #3bcabb #b66028 #b33736'),
    dark: series('#bd891c #88437b #c176b1 #6145b6 #007fca #00ab9d #bc662f #dc5e59'),
  },
  green: {
    name: 'Blue accounts · green work · amber benefits',
    light: series('#3d8e53 #e5a14b #a16100 #5637a7 #0486d3 #3bcabb #ab5b8a #ab4400'),
    dark: series('#21763c #c68427 #905300 #6145b6 #007fca #00ab9d #ab5b8a #c65d26'),
  },
  coastal: {
    name: 'Coastal accounts · warm earnings · violet benefits',
    light: series('#dc785f #634d99 #a792e4 #00628b #19966e #bdac4a #ad5c15 #902559'),
    dark: series('#ce6c54 #66509c #9984d5 #006995 #048f67 #a5952f #994a00 #d76797'),
  },
};

const LEDGER: Record<Mode, Ui> = {
  light: { primary: '#24427a', bg: '#f1efe9', paper: '#fbfaf7', text: '#1d1c1a', text2: '#5b5850', divider: '#dedad0', band: '#1f3560', hero: '#24427a' },
  dark: { primary: '#9db7e8', bg: '#131417', paper: '#1c1d21', text: '#ecebe6', text2: '#b4b1a8', divider: '#33343a', band: '#232c44', hero: '#2b4373' },
};

const SLATE: Record<Mode, Ui> = {
  light: { primary: '#1f4b8f', bg: '#eef1f5', paper: '#fbfcfd', text: '#141a24', text2: '#4f5868', divider: '#d9dee7', hero: '#1f4b8f' },
  dark: { primary: '#9dbcf0', bg: '#0f1319', paper: '#171c24', text: '#e6eaf0', text2: '#aab3c2', divider: '#2a313d', hero: '#28467a' },
};

export const IDENTITIES: { key: string; name: string; scheme: string; style: Style; light: Ui; dark: Ui }[] = [
  // Round 3's likes combined: the headline standing out (L), rounder corners, M's page colours with J's outlines.
  { key: 'O', name: 'Combined', scheme: 'blue', style: { radius: 8, hero: true }, ...SLATE },
  { key: 'J', name: 'Ledger', scheme: 'blue', style: {}, ...LEDGER },
  { key: 'K', name: 'Navy band', scheme: 'blue', style: { radius: 8, band: true }, ...LEDGER },
  { key: 'L', name: 'Navy headline', scheme: 'green', style: { radius: 8, hero: true }, ...LEDGER },
  { key: 'M', name: 'Slate', scheme: 'coastal', style: { radius: 8, cards: 'tonal' }, ...SLATE },
  {
    key: 'N', name: 'Stone', scheme: 'green', style: { radius: 12, cards: 'raised' },
    light: { primary: '#0f5c63', bg: '#f0eeeb', paper: '#fbfaf9', text: '#1e1c1a', text2: '#5a5550', divider: '#dfdbd5' },
    dark: { primary: '#7cc9cf', bg: '#121110', paper: '#1b1a19', text: '#ece9e5', text2: '#b5afa8', divider: '#34312e' },
  },
];

const SERIF = { fontFamily: '"Source Serif 4 Variable", Georgia, serif' };

export function makeTheme(id: (typeof IDENTITIES)[number], mode: Mode, scheme: string) {
  const m = id[mode], s = id.style;
  const light = mode === 'light';
  const card = {
    outlined: {},
    tonal: { border: 0 },
    raised: { border: 0, boxShadow: light ? '0 1px 2px rgba(20,24,40,.06), 0 6px 20px rgba(20,24,40,.07)' : '0 1px 2px rgba(0,0,0,.5)' },
  }[s.cards ?? 'outlined'];
  const onDark = light ? '#ffffff' : '#e8ecf5';
  return createTheme({
    shape: { borderRadius: s.radius ?? 4 },
    palette: {
      mode,
      primary: { main: m.primary },
      background: { default: m.bg, paper: m.paper },
      text: { primary: m.text, secondary: m.text2 },
      divider: m.divider,
      // @ts-expect-error prototype: custom palette key read by the charts
      series: SCHEMES[scheme][mode],
    },
    typography: {
      fontFamily: '"Source Sans 3 Variable", system-ui, sans-serif',
      fontSize: 15,
      h1: SERIF, h2: SERIF, h3: SERIF, h4: SERIF, h5: SERIF, h6: SERIF,
      overline: { letterSpacing: '0.08em' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { fontVariantNumeric: 'tabular-nums' },
          // Hooks on layout A's header row and headline card; only some looks use them.
          ...(s.band && {
            '.app-band': { background: m.band, color: onDark, borderBottomColor: 'transparent !important' },
            '.app-band .MuiTab-root': { color: alpha(onDark, 0.72) },
            '.app-band .MuiTab-root.Mui-selected': { color: onDark },
            '.app-band .MuiTabs-indicator': { backgroundColor: onDark },
            '.app-band .MuiButton-root': { color: onDark },
          }),
          ...(s.hero && {
            '.MuiPaper-root.headline-card': { background: m.hero, color: '#ffffff', border: 0 },
            '.headline-card .MuiTypography-root': { color: 'inherit' },
            '.headline-card .MuiChip-root': { color: '#ffffff', borderColor: alpha('#ffffff', 0.5) },
          }),
        },
      },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none', variants: [{ props: { variant: 'outlined' }, style: card }] } } },
    },
  });
}
