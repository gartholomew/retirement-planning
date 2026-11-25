import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { useState } from "react";
import { examplePlan } from "@/plan";
import {
  PROTOTYPE_STORAGE_KEY,
  PrototypeSwitcher,
  remembering,
  useVariant,
} from "@/ui/ColourSchemePrototype";
import { StartScreen } from "@/ui/StartScreen";
import { theme } from "@/ui/theme";
import { Workspace } from "@/ui/Workspace";

export function App() {
  const [exploringExample, setExploringExample] = useState(false);
  const [variant, setVariant] = useVariant();
  return (
    // PROTOTYPE: storage only with ?remember=1. noSsr applies the scheme in the first render, before
    // the first paint, so a stored choice needs no script ahead of the page.
    <ThemeProvider
      theme={theme}
      noSsr={new URLSearchParams(location.search).get("nossr") !== "0"}
      {...(remembering
        ? { modeStorageKey: PROTOTYPE_STORAGE_KEY }
        : { storageManager: null })}
    >
      <CssBaseline />
      {exploringExample ? (
        <Workspace storedPlan={examplePlan} isExample variant={variant} />
      ) : (
        <StartScreen
          variant={variant}
          onExploreExample={() => {
            setExploringExample(true);
          }}
        />
      )}
      {import.meta.env.DEV && (
        <PrototypeSwitcher variant={variant} onVariant={setVariant} />
      )}
    </ThemeProvider>
  );
}
