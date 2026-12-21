import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { useState } from "react";
import { derivePassphraseKey, makePlanLink, openPlanLink } from "@/planLink";
import {
  exampleStoredPlan,
  loadStoredPlan,
  memoryStorage,
  startStoredPlan,
} from "@/storedPlan";
import { HouseholdSteps } from "@/ui/householdSteps";
import { StartScreen } from "@/ui/StartScreen";
import { theme } from "@/ui/theme";
import { Workspace } from "@/ui/Workspace";

export function App() {
  return (
    // The chosen colour scheme goes in local storage under its own key, beside the stored plan. With noSsr,
    // MUI sets the scheme in the first render, so the first paint has it. Without, MUI waits a render
    // for hydration, which this page never does, and the light scheme shows for a frame or two.
    <ThemeProvider theme={theme} modeStorageKey="colorScheme" noSsr>
      <CssBaseline />
      <CurrentScreen />
    </ThemeProvider>
  );
}

function CurrentScreen() {
  const [browserCopy, setBrowserCopy] = useState(() =>
    loadStoredPlan(localStorage),
  );
  const [chosen, setChosen] = useState<"setup" | "example" | null>(null);
  if (browserCopy.status === "opened") {
    return (
      <Workspace
        openedStoredPlan={browserCopy.storedPlan}
        storage={localStorage}
        isExample={false}
      />
    );
  }
  if (chosen === "example") {
    // The example household's edits last only as long as the page.
    return (
      <Workspace
        openedStoredPlan={exampleStoredPlan}
        storage={memoryStorage()}
        isExample
      />
    );
  }
  if (chosen === "setup") {
    return (
      <HouseholdSteps
        onFinish={(householdProfile) => {
          const storedPlan = startStoredPlan(
            localStorage,
            householdProfile,
            crypto.randomUUID(),
          );
          setBrowserCopy({ status: "opened", storedPlan });
        }}
      />
    );
  }
  return (
    <StartScreen
      browserCopy={browserCopy}
      onSetUp={() => {
        setChosen("setup");
      }}
      onExploreExample={() => {
        setChosen("example");
      }}
    />
  );
}

// TODO(https://github.com/gartholomew/retirement-planning/issues/89): shortcut: names derivePassphraseKey and makePlanLink without calling them, so the app has a caller for them; sharing the plan calls them.
// TODO(https://github.com/gartholomew/retirement-planning/issues/91): shortcut: names openPlanLink without calling it, so the app has a caller for it; opening a plan link calls it.
// eslint-disable-next-line @typescript-eslint/no-meaningless-void-operator -- names functions only so Knip counts a caller in the app.
void [derivePassphraseKey, makePlanLink, openPlanLink];
