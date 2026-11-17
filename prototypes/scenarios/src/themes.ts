// PROTOTYPE, throw away. Round 2 of candidate visual identities, grown from round 1's favourite
// (Ledger colours with Source Sans 3 + Source Serif 4 headings). Each is a typeface, a palette in light
// and dark, and a component style (corners, cards, tables, button case).
// Fonts are bundled from @fontsource (OFL-1.1), so the page makes no third-party request.
// Chart colours were ordered with the dataviz skill's validator: every hard gate passes in both modes.
// CPP and OAS are one hue at two lightness steps, and no other fill sits within 40° of that hue.
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/ibm-plex-sans/wght.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource-variable/source-sans-3/wght.css';
import '@fontsource-variable/source-serif-4/wght.css';
import '@fontsource-variable/newsreader/wght.css';
import '@fontsource-variable/fraunces/wght.css';
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import { alpha, createTheme } from '@mui/material';

export type Mode = 'light' | 'dark';
// Fill order matches the income chart's stack; the three account types also stack on the investments chart.
type Series = { employment: string; cpp: string; oas: string; rrsp: string; tfsa: string; nonReg: string; other: string; mortgage: string };
type ModeSpec = { primary: string; bg: string; paper: string; text: string; text2: string; divider?: string; series: Series };
type Style = { radius?: number; sentence?: boolean; smallCaps?: boolean; cards?: 'outlined' | 'rule' | 'raised'; ruled?: boolean };
export type Font = { key: string; name: string; body: string; heading?: string; figures?: string; size?: number };

const series = (s: string): Series => {
  const [employment, cpp, oas, rrsp, tfsa, nonReg, other, mortgage] = s.split(' ');
  return { employment, cpp, oas, rrsp, tfsa, nonReg, other, mortgage };
};

const SANS3 = '"Source Sans 3 Variable"';
export const FONTS: Font[] = [
  { key: 'source', name: 'Source Sans 3 + Source Serif 4 headings', body: SANS3, heading: '"Source Serif 4 Variable"', size: 15 },
  { key: 'newsreader', name: 'Source Sans 3 + Newsreader headings', body: SANS3, heading: '"Newsreader Variable"', size: 15 },
  { key: 'fraunces', name: 'Source Sans 3 + Fraunces headings', body: SANS3, heading: '"Fraunces Variable"', size: 15 },
  { key: 'inter', name: 'Inter', body: '"Inter Variable"' },
  { key: 'plex', name: 'IBM Plex Sans + Plex Mono figures', body: '"IBM Plex Sans Variable"', figures: '"IBM Plex Mono"' },
  { key: 'atkinson', name: 'Atkinson Hyperlegible Next', body: '"Atkinson Hyperlegible Next Variable"', size: 15 },
];

const LEDGER_LIGHT = { primary: '#24427a', bg: '#f1efe9', paper: '#fbfaf7', text: '#1d1c1a', text2: '#5b5850', divider: '#dedad0' };
const LEDGER_DARK = { primary: '#9db7e8', bg: '#131417', paper: '#1c1d21', text: '#ecebe6', text2: '#b4b1a8', divider: '#33343a' };

export const IDENTITIES: { key: string; name: string; font: string; style: Style; light: ModeSpec; dark: ModeSpec }[] = [
  {
    key: 'E', name: 'Ledger', font: 'source', style: {},
    light: { ...LEDGER_LIGHT, series: series('#d5a13c #8c467e #d387c2 #295ca5 #009a9b #7a6eb7 #73a967 #b33736') },
    dark: { ...LEDGER_DARK, series: series('#bd891c #88437b #c176b1 #3568b2 #00a0a1 #63579d #6da361 #d55753') },
  },
  {
    key: 'F', name: 'Annual report', font: 'source', style: { radius: 2, sentence: true, smallCaps: true, cards: 'rule', ruled: true },
    light: { primary: '#7a2433', bg: '#f4efe3', paper: '#fcf9f2', text: '#26211c', text2: '#5e554a', divider: '#e3dccd', series: series('#7e903e #823f6e #cc83b4 #505ba7 #d0a43a #5682bb #bf623d #a12e3c') },
    dark: { primary: '#e3a0a8', bg: '#151311', paper: '#1d1a17', text: '#efe9df', text2: '#bdb3a6', divider: '#39332c', series: series('#788a37 #884574 #c178a9 #5e6ab7 #b88c19 #4a76ae #c66843 #d15a63') },
  },
  {
    key: 'G', name: 'Green ledger', font: 'newsreader', style: { radius: 6, sentence: true, ruled: true },
    light: { primary: '#1f4d3a', bg: '#ebf1e7', paper: '#f7faf5', text: '#17241c', text2: '#4f5e54', divider: '#cfdcca', series: series('#12a7a7 #e5a14b #a16100 #9ca652 #806ab9 #3d8e53 #0068a7 #9d1e60') },
    dark: { primary: '#8fd1b0', bg: '#0c110e', paper: '#121814', text: '#e3ece5', text2: '#a8b8ad', divider: '#26342b', series: series('#00a0a1 #c68427 #905300 #909a45 #6f59a6 #439458 #1c7abb #df5e97') },
  },
  {
    key: 'H', name: 'Soft', font: 'fraunces', style: { radius: 14, sentence: true, cards: 'raised' },
    light: { primary: '#3c4fa0', bg: '#eef0f6', paper: '#fbfbfd', text: '#1a1d26', text2: '#565c6e', divider: '#dde0ea', series: series('#dc785f #5e4f9c #a194e7 #2b9667 #49abd6 #d7aa42 #a85c90 #9b1248') },
    dark: { primary: '#a9b6f2', bg: '#10131a', paper: '#171a21', text: '#e8eaf0', text2: '#b0b6c6', divider: '#2b303b', series: series('#ce6c54 #61529f #9386d8 #007d50 #3398c2 #b88c19 #a85c90 #e76187') },
  },
  {
    // Ledger's UI with chart colours grouped by kind: work, government (a pair), accounts (one blue family), equity.
    key: 'I', name: 'Families', font: 'source', style: {},
    light: { ...LEDGER_LIGHT, series: series('#d5a13c #8c467e #d387c2 #5637a7 #0486d3 #3bcabb #b66028 #b33736') },
    dark: { ...LEDGER_DARK, series: series('#bd891c #88437b #c176b1 #6145b6 #007fca #00ab9d #bc662f #dc5e59') },
  },
];

const stack = (f: string) => `${f}, system-ui, sans-serif`;

export function makeTheme(id: (typeof IDENTITIES)[number], mode: Mode, font: Font) {
  const m = id[mode], s = id.style;
  const heading = font.heading ? { fontFamily: `${font.heading}, Georgia, serif` } : {};
  const figures = font.figures ? { fontFamily: `${font.figures}, ui-monospace, monospace` } : {};
  const card = {
    outlined: {},
    rule: { border: 0, borderTop: `2px solid ${m.text}`, borderRadius: 0 },
    raised: { border: 0, boxShadow: mode === 'light' ? '0 1px 2px rgba(20,24,40,.06), 0 6px 20px rgba(20,24,40,.07)' : '0 1px 2px rgba(0,0,0,.5)' },
  }[s.cards ?? 'outlined'];
  return createTheme({
    shape: { borderRadius: s.radius ?? 4 },
    palette: {
      mode,
      primary: { main: m.primary },
      background: { default: m.bg, paper: m.paper },
      text: { primary: m.text, secondary: m.text2 },
      ...(m.divider && { divider: m.divider }),
      // @ts-expect-error prototype: custom palette key read by the charts
      series: m.series,
    },
    typography: {
      fontFamily: stack(font.body),
      fontSize: font.size ?? 14,
      h1: heading, h2: heading, h4: heading, h5: heading, h6: heading,
      h3: { ...heading, ...figures }, // the headline figure
      overline: s.smallCaps
        ? { textTransform: 'none', fontVariantCaps: 'all-small-caps', fontSize: '0.95rem', letterSpacing: '0.06em', fontWeight: 600 }
        : { letterSpacing: '0.08em' },
      ...(s.sentence && { button: { textTransform: 'none', fontWeight: 600 } }),
    },
    components: {
      MuiCssBaseline: { styleOverrides: { body: { fontVariantNumeric: 'tabular-nums' } } },
      MuiTableCell: {
        styleOverrides: {
          root: { variants: [{ props: { align: 'right' }, style: figures }] }, // figures only, not labels
          ...(s.ruled && {
            head: { fontWeight: 600, borderBottom: `3px double ${m.text}` },
            body: { borderBottom: `1px solid ${alpha(m.primary, 0.18)}` },
          }),
        },
      },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none', variants: [{ props: { variant: 'outlined' }, style: card }] } } },
    },
  });
}
