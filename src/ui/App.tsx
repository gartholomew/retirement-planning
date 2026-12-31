import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { Activity, useState } from "react";
import type { HouseholdProfile } from "@/engine";
import {
  exampleStoredPlan,
  inMemoryStoreOf,
  StoredPlanStore,
  type StoredPlan,
  type StoredPlanState,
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
import { useIsStorageFailing } from "@/ui/useIsStorageFailing";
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
  const isStorageFailing = useIsStorageFailing(browserStore);
  // null until the example household is explored.
  const [exampleStore, setExampleStore] = useState<StoredPlanStore | null>(
    null,
  );
  const [isWorkspaceOpenedBySetup, setIsWorkspaceOpenedBySetup] =
    useState(false);
  // Another browser tab can take away the plan set up here, by removing it or storing one this tab can't open. The next
  // workspace counts as opened by setup only if setup finishes again.
  if (isWorkspaceOpenedBySetup && browserStoredPlanState.status !== "opened")
    setIsWorkspaceOpenedBySetup(false);
  const { planLink, arrivalCount, dismissPlanLink } = useArrivedPlanLink();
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
  // A plan link stays in the address bar while this browser's plan is from a newer version of the planner. The start
  // screen asks for the reload that opens both, so it shows in place of the example household until the link is
  // dismissed.
  const isLinkWaitingForReload =
    planLink !== null && browserStoredPlanState.status === "newer";
  const isExploringExample = exampleStore !== null && !isLinkWaitingForReload;
  // The example household's stored plan is always open: no screen offers to remove it, and other tabs never change a
  // store held in memory.
  if (!isExploringExample && browserStoredPlanState.status !== "opened") {
    return (
      <>
        {/* Hidden rather than taken away, so "Not now" brings back what's been entered in household setup. */}
        <Activity mode={sharedPlanPage ? "hidden" : "visible"}>
          <StartOrSetupScreen
            // A plan that opens takes this screen away, and setup with it. The key also ends setup when another tab
            // stores a plan that this tab can't open.
            key={browserStoredPlanState.status}
            browserStoredPlanState={browserStoredPlanState}
            isStorageFailing={isStorageFailing}
            onFinishSetup={(householdProfile) => {
              browserStore.startStoredPlan(householdProfile);
              setIsWorkspaceOpenedBySetup(true);
              void requestPersistentStorage();
            }}
            onExploreExample={() => {
              setExampleStore(inMemoryStoreOf(exampleStoredPlan));
              // A plan link that waits for the reload would keep the start screen up.
              dismissPlanLink();
            }}
          />
        </Activity>
        {sharedPlanPage}
      </>
    );
  }
  if (sharedPlanPage) return sharedPlanPage;
  return (
    <>
      <Workspace
        // The workspace starts afresh on this browser's plan, without the example household's folded levers or open
        // audit view.
        key={isExploringExample ? "example" : "browser"}
        store={exampleStore ?? browserStore}
        isExample={isExploringExample}
        isOpenedBySetup={isWorkspaceOpenedBySetup}
      />
      {planLink !== null && browserStoredPlanState.status === "opened" && (
        <OpenPlanDialog
          key={arrivalCount}
          planLink={planLink}
          storedPlan={browserStoredPlanState.storedPlan}
          onReplace={takePlanFromLink}
          onDismiss={dismissPlanLink}
        />
      )}
    </>
  );
}

/** The start screen, or household setup once it's started, while this browser has no stored plan open. */
function StartOrSetupScreen({
  browserStoredPlanState,
  isStorageFailing,
  onFinishSetup,
  onExploreExample,
}: {
  browserStoredPlanState: Exclude<StoredPlanState, { status: "opened" }>;
  isStorageFailing: boolean;
  onFinishSetup: (householdProfile: HouseholdProfile) => void;
  onExploreExample: () => void;
}) {
  const [isSettingUpHousehold, setIsSettingUpHousehold] = useState(false);
  if (isSettingUpHousehold) return <HouseholdSetup onFinish={onFinishSetup} />;
  return (
    <StartScreen
      browserStoredPlanState={browserStoredPlanState}
      isStorageFailing={isStorageFailing}
      onSetUp={() => {
        setIsSettingUpHousehold(true);
      }}
      onExploreExample={onExploreExample}
    />
  );
}
