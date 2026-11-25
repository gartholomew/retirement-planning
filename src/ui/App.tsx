import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { useState } from "react";
import { examplePlan } from "@/plan";
import { StartScreen } from "@/ui/StartScreen";
import { theme } from "@/ui/theme";
import { Workspace } from "@/ui/Workspace";

export function App() {
  const [exploringExample, setExploringExample] = useState(false);
  return (
    // The chosen colour scheme goes in local storage under its own key, beside the plan. With noSsr,
    // MUI sets the scheme in the first render, so the first paint has it. Without, MUI waits a render
    // for hydration, which this page never does, and the light scheme shows for a frame or two.
    <ThemeProvider theme={theme} modeStorageKey="colorScheme" noSsr>
      <CssBaseline />
      {exploringExample ? (
        <Workspace storedPlan={examplePlan} isExample />
      ) : (
        <StartScreen
          onExploreExample={() => {
            setExploringExample(true);
          }}
        />
      )}
    </ThemeProvider>
  );
}
