// PROTOTYPE, throw away. Four candidate visual identities (typeface + palette), each in light and dark.
// Fonts are bundled from @fontsource (OFL-1.1), so the page makes no third-party request.
// Chart colours were ordered with the dataviz skill's validator: every hard gate passes in both modes
// (adjacent CVD and normal-vision separation in the income stack's order, lightness band, chroma floor).
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/ibm-plex-sans/wght.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource-variable/source-sans-3/wght.css';
import '@fontsource-variable/source-serif-4/wght.css';
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import { createTheme } from '@mui/material';

export type Mode = 'light' | 'dark';
// Fill order matches the income chart's stack; the three account types also stack on the investments chart.
type Series = { employment: string; cpp: string; oas: string; rrsp: string; tfsa: string; nonReg: string; other: string; mortgage: string };
type ModeSpec = { primary: string; bg: string; paper: string; text: string; text2: string; divider?: string; series: Series };
export type Font = { key: string; name: string; body: string; heading?: string; figures?: string; size?: number };

const series = (s: string): Series => {
  const [employment, cpp, oas, rrsp, tfsa, nonReg, other, mortgage] = s.split(' ');
  return { employment, cpp, oas, rrsp, tfsa, nonReg, other, mortgage };
};

export const FONTS: Font[] = [
  { key: 'inter', name: 'Inter', body: '"Inter Variable"' },
  { key: 'plex', name: 'IBM Plex Sans + Plex Mono figures', body: '"IBM Plex Sans Variable"', figures: '"IBM Plex Mono"' },
  { key: 'source', name: 'Source Sans 3 + Source Serif 4 headings', body: '"Source Sans 3 Variable"', heading: '"Source Serif 4 Variable"', size: 15 },
  { key: 'atkinson', name: 'Atkinson Hyperlegible Next', body: '"Atkinson Hyperlegible Next Variable"', size: 15 },
];

export const IDENTITIES: { key: string; name: string; font: string; light: ModeSpec; dark: ModeSpec }[] = [
  {
    key: 'A', name: 'Plain', font: 'inter',
    light: { primary: '#1c5cab', bg: '#f4f4f2', paper: '#fcfcfb', text: '#0b0b0b', text2: '#52514e', series: series('#eda100 #1baf7a #eb6834 #2a78d6 #008300 #6250d6 #e87ba4 #e34948') },
    dark: { primary: '#86b6ef', bg: '#111110', paper: '#1a1a19', text: '#f0efec', text2: '#c3c2b7', series: series('#c98500 #199e70 #d95926 #3987e5 #0ca30c #9085e9 #d55181 #e66767') },
  },
  {
    key: 'B', name: 'Ledger', font: 'plex',
    light: { primary: '#24427a', bg: '#f1efe9', paper: '#fbfaf7', text: '#1d1c1a', text2: '#5b5850', divider: '#dedad0', series: series('#d5a13c #924b84 #73a967 #295ca5 #009a9b #7a6eb7 #c16e2d #b33736') },
    dark: { primary: '#9db7e8', bg: '#131417', paper: '#1c1d21', text: '#ecebe6', text2: '#b4b1a8', divider: '#33343a', series: series('#bd891c #9f5790 #6da361 #3568b2 #00a0a1 #63579d #ba6826 #d55753') },
  },
  {
    key: 'C', name: 'Coast', font: 'source',
    light: { primary: '#0b5f5a', bg: '#edf2f2', paper: '#f9fbfb', text: '#13262b', text2: '#4b5f64', divider: '#d3dfe0', series: series('#b26232 #8463a8 #1b8864 #0068a7 #9ca652 #50b9df #df8071 #b54076') },
    dark: { primary: '#6fc7bb', bg: '#0d1416', paper: '#141c1f', text: '#e6eeef', text2: '#a9babd', divider: '#26363a', series: series('#b86838 #8a68ae #2d9570 #2580c1 #909a45 #32a0c5 #d17465 #d45c91') },
  },
  {
    key: 'D', name: 'Hyperlegible', font: 'atkinson',
    light: { primary: '#0050a0', bg: '#f2f2f2', paper: '#ffffff', text: '#000000', text2: '#333333', series: series('#51b5ea #c673a3 #ef9a13 #6959ae #00986c #0065b4 #c6b236 #d44f13') },
    dark: { primary: '#8cc4ff', bg: '#000000', paper: '#121212', text: '#ffffff', text2: '#d6d6d6', series: series('#2e97ca #bf6d9d #cf7d00 #7565bb #029e72 #1577c8 #a89400 #db551d') },
  },
];

const stack = (f: string) => `${f}, system-ui, sans-serif`;

export function makeTheme(id: (typeof IDENTITIES)[number], mode: Mode, font: Font) {
  const m = id[mode];
  const heading = font.heading ? { fontFamily: `${font.heading}, Georgia, serif` } : {};
  const figures = font.figures ? { fontFamily: `${font.figures}, ui-monospace, monospace` } : {};
  return createTheme({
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
      overline: { letterSpacing: '0.08em' },
    },
    components: {
      MuiCssBaseline: { styleOverrides: { body: { fontVariantNumeric: 'tabular-nums' } } },
      MuiTableCell: { styleOverrides: { root: { variants: [{ props: { align: 'right' }, style: figures }] } } }, // figures only, not labels
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } }, // no grey lift on dark surfaces
    },
  });
}
