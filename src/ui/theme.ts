// Bundled by Vite from Fontsource, so the page makes no request to a third party.
import "@fontsource-variable/source-sans-3/wght.css";
import "@fontsource-variable/source-serif-4/wght.css";
import { createTheme } from "@mui/material/styles";
// Types only. MUI types `theme.vars` as optional, but `cssVariables` below always creates it.
// The charts read their colours from `theme.vars`, so the colours follow light and dark mode.
import type {} from "@mui/material/themeCssVarsAugmentation";

declare module "@mui/material/styles" {
  interface Palette {
    headline: Palette["primary"];
    chart: ChartColors;
  }
  interface PaletteOptions {
    headline?: PaletteOptions["primary"];
    chart?: ChartColors;
  }
}

/** Pay and each kind of account keep one colour on every chart. */
interface ChartColors {
  pay: string;
  rrsp: string;
  tfsa: string;
  nonRegistered: string;
}

const headingFont = { fontFamily: '"Source Serif 4 Variable", Georgia, serif' };

/** The planner's look in light and dark. */
export const theme = createTheme({
  // A class on <html> picks the scheme, so a choice in the colour scheme menu can override the system's.
  cssVariables: { colorSchemeSelector: "class" },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#1f4b8f" },
        background: { default: "#eef1f5", paper: "#fbfcfd" },
        text: { primary: "#141a24", secondary: "#4f5868" },
        divider: "#d9dee7",
        headline: { main: "#1f4b8f", contrastText: "#ffffff" },
        chart: {
          pay: "#d5a13c",
          rrsp: "#5637a7",
          tfsa: "#0486d3",
          nonRegistered: "#3bcabb",
        },
        // MUI's default red, #d32f2f, falls below 4.5:1 contrast on the page's background. MUI's own darker red,
        // #c62828, passes.
        error: { main: "#c62828" },
        // MUI's default orange, #ed6c02, gets white text at only 3.1:1 contrast. The amber of MUI's dark scheme gets
        // dark text, which passes 4.5:1.
        warning: { main: "#ffa726" },
      },
    },
    dark: {
      palette: {
        primary: { main: "#9dbcf0" },
        background: { default: "#0f1319", paper: "#171c24" },
        text: { primary: "#e6eaf0", secondary: "#aab3c2" },
        divider: "#2a313d",
        headline: { main: "#28467a", contrastText: "#ffffff" },
        chart: {
          pay: "#bd891c",
          rrsp: "#6145b6",
          tfsa: "#007fca",
          nonRegistered: "#00ab9d",
        },
      },
    },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '"Source Sans 3 Variable", system-ui, sans-serif',
    fontSize: 15,
    // Figures are tabular in every variant, so they line up in body text, inputs and buttons alike.
    allVariants: { fontVariantNumeric: "tabular-nums" },
    h1: headingFont,
    h2: headingFont,
    h3: headingFont,
    h4: headingFont,
    h5: headingFont,
    h6: headingFont,
  },
  components: {
    MuiCard: { defaultProps: { variant: "outlined" } },
    // MUI puts an open menu at the end of <body>. That's outside every landmark, which breaks axe's `region` rule. This
    // keeps a menu where its component renders it, inside the landmark there. A screen reader still reaches the menu:
    // MUI hides the rest of the page from it, but not the elements the menu is inside.
    MuiMenu: { defaultProps: { disablePortal: true } },
    // MUI lightens dark-mode paper by its elevation. The planner's paper keeps its own colour.
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    // A step's circle fills its icon edge to edge. The 15px font size puts the icon on fractional pixels.
    // On fractional pixels, an SVG's default `overflow: hidden` shaves the circle's right and bottom edges.
    MuiStepIcon: { styleOverrides: { root: { overflow: "visible" } } },
  },
});
