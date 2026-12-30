import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { Activity, useState, type ReactElement } from "react";
import type { HouseholdProfile } from "@/engine";
import {
  exampleStoredPlan,
  inMemoryStoreOf,
  StoredPlanStore,
  type StoredPlan,
} from "@/storedPlan";
import { HouseholdSetup } from "@/ui/householdSetup";
import {
  OpenPlanDialog,
  OpenSharedPlanPage,
  useArrivedPlanLink,
} from "@/ui/planLinkOpening";
import { requestPersistentStorage } from "@/ui/requestPersistentStorage";
import { StartScreen } from "@/ui/StartScreen";
import { theme } from "@/ui/theme";
import { useStoredPlanState } from "@/ui/useStoredPlanState";
import { Workspace } from "@/ui/workspace";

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
  const browserStoredPlanState = useStoredPlanState(browserStore);
  // null until the example household is explored.
  const [exampleStore, setExampleStore] = useState<StoredPlanStore | null>(
    null,
  );
  const [isSettingUpHousehold, setIsSettingUpHousehold] = useState(false);
  const { planLink, arrivalCount, dismissPlanLink } = useArrivedPlanLink();
  // Setup ends once there's a stored plan, made here or in another tab. If another tab then removes the plan, this tab
  // shows the start screen.
  if (isSettingUpHousehold && browserStoredPlanState.status !== "none")
    setIsSettingUpHousehold(false);
  // A plan link stays in the address bar while this browser's plan is from a newer version of the planner. The start
  // screen asks for the reload that opens both, so the example household gives way to it.
  if (planLink !== null && browserStoredPlanState.status === "newer") {
    setExampleStore(null);
    dismissPlanLink();
  }
  const takePlanFromLink = (storedPlan: StoredPlan) => {
    browserStore.takeStoredPlanFromLink(storedPlan);
    setExampleStore(null);
    dismissPlanLink();
  };
  const sharedPlanPage = planLink !== null &&
    (browserStoredPlanState.status === "none" ||
      browserStoredPlanState.status === "refused") && (
      <OpenSharedPlanPage
        // Another link starts afresh, without the passphrase typed for this one.
        key={arrivalCount}
        planLink={planLink}
        isBrowserPlanRefused={browserStoredPlanState.status === "refused"}
        onOpened={takePlanFromLink}
        onDismiss={dismissPlanLink}
      />
    );
  if (isSettingUpHousehold) {
    return (
      <SetupScreen
        sharedPlanPage={sharedPlanPage}
        onFinish={(householdProfile) => {
          browserStore.startStoredPlan(householdProfile);
          void requestPersistentStorage();
        }}
      />
    );
  }
  if (sharedPlanPage) return sharedPlanPage;
  const openPlanDialog = planLink !== null &&
    browserStoredPlanState.status === "opened" && (
      <OpenPlanDialog
        key={arrivalCount}
        planLink={planLink}
        storedPlan={browserStoredPlanState.storedPlan}
        onReplace={takePlanFromLink}
        onDismiss={dismissPlanLink}
      />
    );
  if (exampleStore) {
    return (
      <>
        <ExampleWorkspace store={exampleStore} />
        {openPlanDialog}
      </>
    );
  }
  if (browserStoredPlanState.status === "opened") {
    return (
      <>
        <Workspace
          storedPlan={browserStoredPlanState.storedPlan}
          onStoredPlanAction={(action) => {
            browserStore.changeStoredPlan(action);
          }}
          onRemovePlan={() => {
            browserStore.removeStoredPlan();
          }}
          isExample={false}
        />
        {openPlanDialog}
      </>
    );
  }
  return (
    <StartScreen
      browserStoredPlanState={browserStoredPlanState}
      onSetUp={() => {
        setIsSettingUpHousehold(true);
      }}
      onExploreExample={() => {
        setExampleStore(inMemoryStoreOf(exampleStoredPlan));
      }}
    />
  );
}

/**
 * Household setup, or the page a plan link opened during it. Setup is hidden behind the page rather than taken away, so
 * "Not now" brings back what's been entered.
 */
function SetupScreen({
  sharedPlanPage,
  onFinish,
}: {
  /** false when no plan link has arrived. */
  sharedPlanPage: ReactElement | false;
  onFinish: (householdProfile: HouseholdProfile) => void;
}) {
  return (
    <>
      <Activity mode={sharedPlanPage ? "hidden" : "visible"}>
        <HouseholdSetup onFinish={onFinish} />
      </Activity>
      {sharedPlanPage}
    </>
  );
}

function ExampleWorkspace({ store }: { store: StoredPlanStore }) {
  const storedPlanState = useStoredPlanState(store);
  // The example household's stored plan is always open: no screen offers to remove it, and other tabs never change a
  // store held in memory.
  if (storedPlanState.status !== "opened") return null;
  return (
    <Workspace
      storedPlan={storedPlanState.storedPlan}
      onStoredPlanAction={(action) => {
        store.changeStoredPlan(action);
      }}
      onRemovePlan={() => {
        store.removeStoredPlan();
      }}
      isExample
    />
  );
}
