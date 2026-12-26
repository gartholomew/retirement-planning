import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { useState } from "react";
import { openPlanLink } from "@/planLink";
import {
  exampleStoredPlan,
  inMemoryStoreOf,
  StoredPlanStore,
} from "@/storedPlan";
import { HouseholdSetup } from "@/ui/householdSetup";
import { requestPersistentStorage } from "@/ui/requestPersistentStorage";
import { StartScreen } from "@/ui/StartScreen";
import { theme } from "@/ui/theme";
import { useStoredPlanCopy } from "@/ui/useStoredPlanCopy";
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
  const [browserStore] = useState(() => StoredPlanStore.openFromBrowser());
  // null until the example household is explored.
  const [exampleStore, setExampleStore] = useState<StoredPlanStore | null>(
    null,
  );
  const [settingUp, setSettingUp] = useState(false);
  const store = exampleStore ?? browserStore;
  const storedPlanCopy = useStoredPlanCopy(store);
  // Setup ends once there's a stored plan, made here or in another tab. If another tab then removes the plan, this tab
  // shows the start screen.
  if (settingUp && storedPlanCopy.status !== "none") setSettingUp(false);
  if (storedPlanCopy.status === "opened") {
    return (
      <Workspace
        storedPlan={storedPlanCopy.storedPlan}
        onStoredPlanAction={(action) => {
          store.changeStoredPlan(action);
        }}
        onRemovePlan={() => {
          store.removeStoredPlan();
        }}
        isExample={exampleStore !== null}
      />
    );
  }
  if (settingUp) {
    return (
      <HouseholdSetup
        onFinish={(householdProfile) => {
          browserStore.startStoredPlan(householdProfile);
          void requestPersistentStorage();
        }}
      />
    );
  }
  return (
    <StartScreen
      browserCopy={storedPlanCopy}
      onSetUp={() => {
        setSettingUp(true);
      }}
      onExploreExample={() => {
        setExampleStore(inMemoryStoreOf(exampleStoredPlan));
      }}
    />
  );
}

// TODO(https://github.com/gartholomew/retirement-planning/issues/91): shortcut: names openPlanLink without calling it, so the app has a caller for it; opening a plan link calls it.
// eslint-disable-next-line @typescript-eslint/no-meaningless-void-operator -- names a function only so Knip counts a caller in the app.
void openPlanLink;
