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
    // Without storage, the colour scheme always follows the system. Nothing but the plan goes in local storage.
    <ThemeProvider theme={theme} storageManager={null}>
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
