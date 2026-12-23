import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { useState, useSyncExternalStore } from "react";
import { openPlanLink } from "@/planLink";
import {
  exampleStoredPlan,
  inMemoryStoreOf,
  type StoredPlanStore,
} from "@/storedPlan";
import { HouseholdSteps } from "@/ui/householdSteps";
import { PrototypeBar } from "@/ui/prototype/PrototypeBar";
import {
  currentBrowser,
  subscribeToBrowser,
  type PretendBrowser,
} from "@/ui/prototype/prototypeBrowser";
import { StartScreen } from "@/ui/StartScreen";
import { theme } from "@/ui/theme";
import { useStoredPlanCopy } from "@/ui/useStoredPlanCopy";
import { Workspace } from "@/ui/Workspace";

export function App() {
  const browser = useSyncExternalStore(subscribeToBrowser, currentBrowser);
  return (
    // The chosen colour scheme goes in local storage under its own key, beside the stored plan. With noSsr,
    // MUI sets the scheme in the first render, so the first paint has it. Without, MUI waits a render
    // for hydration, which this page never does, and the light scheme shows for a frame or two.
    <ThemeProvider theme={theme} modeStorageKey="colorScheme" noSsr>
      <CssBaseline />
      <CurrentScreen key={browser.pageNumber} browser={browser} />
    </ThemeProvider>
  );
}

// A draft has no balance date, and the planner refuses one with it.
const { balanceDate: _balanceDate, ...filledDraft } =
  exampleStoredPlan.plan.householdProfile;

// PROTOTYPE for issue 330: the pretend browser takes the real one's place, with a bar to control it.
function CurrentScreen({ browser }: { browser: PretendBrowser }) {
  const [exampleStore, setExampleStore] = useState<StoredPlanStore | null>(
    () =>
      browser.firstScreen === "example"
        ? inMemoryStoreOf(exampleStoredPlan)
        : null,
  );
  const [settingUp, setSettingUp] = useState(
    browser.firstScreen === "setupReview",
  );
  const store = exampleStore ?? browser.store;
  const storedPlanCopy = useStoredPlanCopy(store);
  if (settingUp && storedPlanCopy.status !== "none") setSettingUp(false);
  let screen;
  if (storedPlanCopy.status === "opened")
    screen = (
      <Workspace
        storedPlan={storedPlanCopy.storedPlan}
        isSaved={storedPlanCopy.isSaved}
        onStoredPlanAction={(action) => {
          store.changeStoredPlan(action);
        }}
        isExample={exampleStore !== null}
      />
    );
  else if (settingUp)
    screen = (
      <HouseholdSteps
        filledDraft={
          browser.firstScreen === "setupReview" ? filledDraft : undefined
        }
        onFinish={(householdProfile) => {
          browser.store.startStoredPlan(householdProfile);
        }}
      />
    );
  else
    screen = (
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
  return (
    <>
      {screen}
      <PrototypeBar
        browser={browser}
        onScreen={storedPlanCopy}
        isExample={exampleStore !== null}
        settingUp={settingUp}
      />
    </>
  );
}

// TODO(https://github.com/gartholomew/retirement-planning/issues/91): shortcut: names openPlanLink without calling it, so the app has a caller for it; opening a plan link calls it.
// eslint-disable-next-line @typescript-eslint/no-meaningless-void-operator -- names a function only so Knip counts a caller in the app.
void openPlanLink;
